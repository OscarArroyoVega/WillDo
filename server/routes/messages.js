// /api/jobs/:jobId/messages — the job's chat.
// index.js runs loadJob first, so req.job is always the signed-in user's job.

const express = require("express");
const { answerQuestion } = require("../lib/answerEngine");
const { HttpError, requiredText, toMessage, unwrap } = require("../lib/http");

const router = express.Router();

const HISTORY_LENGTH = 10;

// GET — every message, oldest first.
router.get("/", async (req, res) => {
  const rows = unwrap(
    await req.supabase
      .from("messages")
      .select("*")
      .eq("job_id", req.job.id)
      .order("created_at", { ascending: true }),
  );
  res.json(rows.map(toMessage));
});

// POST — save the question, answer it from the job's sources, save the answer.
router.post("/", async (req, res) => {
  const { supabase, job } = req;
  const question = requiredText(req.body?.content, "content", 4000);

  // Retrieval assigns citation numbers after ranking passages.
  const sources = unwrap(
    await supabase
      .from("sources")
      .select("id, title, content, sections")
      .eq("job_id", job.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  );
  if (sources.length === 0) {
    throw new HttpError(400, "no_sources", "Add a source before you start chatting.");
  }

  // The last 10 saved messages before this question, oldest first.
  const recent = unwrap(
    await supabase
      .from("messages")
      .select("role, content")
      .eq("job_id", job.id)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LENGTH),
  );
  const history = recent.reverse();

  const answer = await answerQuestion({ question, sources, history });
  const turns = unwrap(
    await supabase.rpc("save_exchange", {
      project: job.id,
      question,
      answer: answer.content,
      refs: answer.citations,
    }),
  );
  const userRow = turns.find((row) => row.role === "user");
  const assistantRow = turns.find((row) => row.role === "assistant");

  res.status(201).json({
    user_message: toMessage(userRow),
    assistant_message: toMessage(assistantRow),
  });
});

module.exports = router;
