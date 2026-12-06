// /api/jobs/:jobId/messages — the job's chat.
// index.js runs loadJob first, so req.job is always the signed-in user's job.

const express = require("express");
const { answerQuestion } = require("../lib/answerEngine");
const { chatModel } = require("../lib/claude");
const { isOpenRouter } = require("../lib/openrouter");
const { HttpError, requiredText, sinceClear, toMessage, unwrap } = require("../lib/http");

const router = express.Router();

const HISTORY_LENGTH = 10;

// GET — the conversation since it was last cleared, oldest first.
router.get("/", async (req, res) => {
  const rows = unwrap(
    await sinceClear(
      req.supabase.from("messages").select("*").eq("job_id", req.job.id),
      req.job,
    ).order("created_at", { ascending: true }),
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

  // The last 10 messages before this question, oldest first. Messages from
  // before the conversation was cleared are left out.
  const recent = unwrap(
    await sinceClear(supabase.from("messages").select("role, content").eq("job_id", job.id), job)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LENGTH),
  );
  const history = recent.reverse();

  // The model and the chunking strategy are the project's chat settings.
  // Both are checked against the server's lists; the request cannot set them.
  const model = chatModel(job.chat_model);
  const answer = await answerQuestion({
    question,
    sources,
    history,
    model,
    chunking: { method: job.chunking, ...job.chunking_options },
  });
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
  // The database saves every answer as written by "anthropic". Correct that
  // for an answer that came through OpenRouter.
  if (isOpenRouter(model)) {
    unwrap(await supabase.from("messages").update({ engine: "openrouter" }).eq("id", assistantRow.id));
    assistantRow.engine = "openrouter";
  }

  res.status(201).json({
    user_message: toMessage(userRow),
    assistant_message: toMessage(assistantRow),
  });
});

module.exports = router;
