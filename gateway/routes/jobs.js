// /api/jobs — list, create, read, update, and delete jobs.

const express = require("express");
const loadJob = require("../middleware/loadJob");
const { isOutputStyle } = require("../lib/outputStyles");
const { JOB_COLUMNS, invalid, requiredText, toJob, unwrap } = require("../lib/http");

const router = express.Router();

// GET /api/jobs — the user's jobs, most recently updated first.
router.get("/", async (req, res) => {
  const rows = unwrap(
    await req.supabase.from("jobs").select(JOB_COLUMNS).order("updated_at", { ascending: false })
  );
  res.json(rows.map(toJob));
});

// POST /api/jobs — create a job. It always starts in the "summary" style.
router.post("/", async (req, res) => {
  const title = requiredText(req.body?.title, "title", 200);

  const row = unwrap(
    await req.supabase
      .from("jobs")
      .insert({ user_id: req.user.id, title, output_style: "summary" })
      .select(JOB_COLUMNS)
      .single()
  );
  res.status(201).json(toJob(row));
});

// GET /api/jobs/:jobId — one job.
router.get("/:jobId", loadJob, (req, res) => {
  res.json(toJob(req.job));
});

// PUT /api/jobs/:jobId — rename, change the output style, or both.
router.put("/:jobId", loadJob, async (req, res) => {
  const body = req.body || {};
  const changes = {};

  if (body.title !== undefined) {
    changes.title = requiredText(body.title, "title", 200);
  }
  if (body.output_style !== undefined) {
    if (!isOutputStyle(body.output_style)) {
      throw invalid("output_style must be one of: summary, bullet_points, briefing_doc, faq.");
    }
    changes.output_style = body.output_style;
  }
  if (Object.keys(changes).length === 0) {
    throw invalid("Send a title, an output_style, or both.");
  }

  changes.updated_at = new Date().toISOString();

  const row = unwrap(
    await req.supabase
      .from("jobs")
      .update(changes)
      .eq("id", req.job.id)
      .select(JOB_COLUMNS)
      .single()
  );
  res.json(toJob(row));
});

// DELETE /api/jobs/:jobId — the database also removes the job's sources and messages.
router.delete("/:jobId", loadJob, async (req, res) => {
  unwrap(await req.supabase.from("jobs").delete().eq("id", req.job.id));
  res.status(204).end();
});

module.exports = router;
