// /api/jobs/:jobId/messages — the job's chat.
// index.js runs loadJob first, so req.job is always the signed-in user's job.

const express = require("express");
const { answerQuestion } = require("../lib/answerEngine");
const { HttpError, requiredText, toMessage, touchJob, unwrap } = require("../lib/http");

const router = express.Router();

const HISTORY_LENGTH = 10;

// GET — every message, oldest first.
router.get("/", async (req, res) => {
  const rows = unwrap(
    await req.supabase
      .from("messages")
      .select("*")
      .eq("job_id", req.job.id)
      .order("created_at", { ascending: true })
  );
  res.json(rows.map(toMessage));
});

// POST — save the question, answer it from the job's sources, save the answer.
router.post("/", async (req, res) => {
  const { supabase, job, user } = req;
  const question = requiredText(req.body?.content, "content", 4000);

  // Sources oldest first: the first one is [1].
  const sources = unwrap(
    await supabase
      .from("sources")
      .select("id, title, content")
      .eq("job_id", job.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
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
      .limit(HISTORY_LENGTH)
  );
  const history = recent.reverse();

  const userRow = unwrap(
    await supabase
      .from("messages")
      .insert({ job_id: job.id, user_id: user.id, role: "user", content: question })
      .select("*")
      .single()
  );

  // The style saved on the job at the moment the question was sent.
  const answer = await answerQuestion({
    question,
    sources,
    outputStyle: job.output_style,
    history,
  });

  const assistantRow = unwrap(
    await supabase
      .from("messages")
      .insert({
        job_id: job.id,
        user_id: user.id,
        role: "assistant",
        content: answer.content,
        output_style: job.output_style,
        engine: answer.engine,
        citations: answer.citations,
      })
      .select("*")
      .single()
  );
  await touchJob(supabase, job.id);

  res.status(201).json({
    user_message: toMessage(userRow),
    assistant_message: toMessage(assistantRow),
  });
});

module.exports = router;
