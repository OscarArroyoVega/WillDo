const express = require("express");
const { catalog, importConnector, pack, supported } = require("../lib/connectors");
const { youtubeSource } = require("../lib/youtube");
const { HttpError, invalid, notFound, requiredText, toSource, unwrap } = require("../lib/http");
const router = express.Router();

router.get("/", async (req, res) => {
  const entries = await catalog(req.user.id);
  res.json(entries.map(({ id, title, kind, scope }) => ({ id, title, kind, scope })));
});

router.post("/", async (req, res) => {
  const body = req.body || {};
  if (body.approved !== true) throw invalid("Approve the connection for this project first.");
  let source;
  if (body.connector_id) {
    const entry = (await catalog(req.user.id)).find((e) => e.id === body.connector_id);
    if (!entry) throw notFound("Connection not found.");
    const existing = unwrap(
      await req.supabase
        .from("sources")
        .select("*")
        .eq("job_id", req.job.id)
        .eq("connector_id", entry.id)
        .maybeSingle(),
    );
    if (existing) return res.json(toSource(existing, { withContent: false }));
    source = {
      title: entry.title,
      kind: entry.kind,
      connector_id: entry.id,
      ...(await importConnector(entry)),
    };
  } else if (body.youtube) {
    source = await youtubeSource(body.youtube);
    const existing = unwrap(
      await req.supabase
        .from("sources")
        .select("id")
        .eq("job_id", req.job.id)
        .eq("connector_id", source.connector_id)
        .maybeSingle(),
    );
    if (existing)
      throw new HttpError(
        409,
        "already_connected",
        "This video is already a source in this project. Remove it first to import it again.",
      );
  } else {
    const title = requiredText(body.title, "Folder name", 200);
    if (
      !Array.isArray(body.files) ||
      body.files.some((file) => !file || !supported.test(file.locator))
    )
      throw invalid("Select a folder containing .txt, .md or .csv documents.");
    source = { title, kind: "folder", ...pack(body.files) };
  }
  const result = await req.supabase
    .from("sources")
    .insert({ ...source, job_id: req.job.id, user_id: req.user.id })
    .select("*")
    .single();
  if (result.error?.code === "23505")
    throw new HttpError(409, "already_connected", "This source is already connected.");
  res.status(201).json(toSource(unwrap(result), { withContent: false }));
});
module.exports = router;
