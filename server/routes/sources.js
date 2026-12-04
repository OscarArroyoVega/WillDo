// /api/jobs/:jobId/sources — list, add, read, and remove a job's sources.
// index.js runs loadJob first, so req.job is always the signed-in user's job.

const express = require("express");
const {
  HttpError,
  invalid,
  isUuid,
  notFound,
  requiredText,
  toSource,
  touchJob,
  unwrap,
} = require("../lib/http");

const router = express.Router();

const MAX_SOURCES = 10;
const MAX_CONTENT = 50000;

// GET — sources oldest first. This order sets each source's citation number.
router.get("/", async (req, res) => {
  const rows = unwrap(
    await req.supabase
      .from("sources")
      .select("*")
      .eq("job_id", req.job.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
  );
  res.json(rows.map((row) => toSource(row, { withContent: false })));
});

// POST — add a source (pasted text, or the text of a file read by the browser).
router.post("/", async (req, res) => {
  const body = req.body || {};
  const title = requiredText(body.title, "title", 200);

  // content is saved exactly as sent, so it is not trimmed.
  const content = body.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw invalid("content is required.");
  }
  if (content.length > MAX_CONTENT) {
    throw invalid("content must be 50,000 characters or fewer.");
  }

  const kind = body.kind === undefined || body.kind === null ? "text" : body.kind;
  if (kind !== "text" && kind !== "file") {
    throw invalid('kind must be "text" or "file".');
  }

  let fileName = null;
  if (body.file_name !== undefined && body.file_name !== null) {
    if (typeof body.file_name !== "string") throw invalid("file_name must be text.");
    fileName = body.file_name.trim() || null;
  }

  const existing = req.job.sources?.[0]?.count ?? 0;
  if (existing >= MAX_SOURCES) {
    throw new HttpError(
      400,
      "source_limit_reached",
      "This job already has the maximum of 10 sources."
    );
  }

  const row = unwrap(
    await req.supabase
      .from("sources")
      .insert({
        job_id: req.job.id,
        user_id: req.user.id,
        title,
        kind,
        file_name: fileName,
        content,
        char_count: content.length,
      })
      .select("*")
      .single()
  );
  await touchJob(req.supabase, req.job.id);

  res.status(201).json(toSource(row, { withContent: true }));
});

// Finds one source in this job, or answers 404.
async function findSource(req) {
  const { sourceId } = req.params;
  if (!isUuid(sourceId)) throw notFound("Source not found.");

  const row = unwrap(
    await req.supabase
      .from("sources")
      .select("*")
      .eq("id", sourceId)
      .eq("job_id", req.job.id)
      .maybeSingle()
  );
  if (!row) throw notFound("Source not found.");
  return row;
}

// GET one source with its full text.
router.get("/:sourceId", async (req, res) => {
  const row = await findSource(req);
  res.json(toSource(row, { withContent: true }));
});

// DELETE — earlier answers keep their saved citations.
router.delete("/:sourceId", async (req, res) => {
  const row = await findSource(req);
  unwrap(await req.supabase.from("sources").delete().eq("id", row.id));
  await touchJob(req.supabase, req.job.id);
  res.status(204).end();
});

module.exports = router;
