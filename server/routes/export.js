// GET /api/jobs/:jobId/export — builds the Markdown export for one answer.
// index.js runs loadJob first, so req.job is always the signed-in user's job.

const express = require("express");
const { OUTPUT_STYLES } = require("../lib/outputStyles");
const { HttpError, isUuid, notFound, unwrap } = require("../lib/http");

const router = express.Router();

// "Riverside Council cleaning tender" + "bullet_points"
//   -> "riverside-council-cleaning-tender-bullet-points.md"
function buildFilename(jobTitle, outputStyle) {
  const titlePart = jobTitle.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
  const stylePart = (outputStyle || "answer").replace(/_/g, "-");
  return `${titlePart}-${stylePart}.md`;
}

// The numbered "Sources used" list. Each line uses the same number as the
// [n] marker in the answer, so "[2]" in the text matches "2." in the list.
function buildSourcesList(answer) {
  const citations = answer.citations || [];
  if (citations.length === 0) return "No sources were used.";

  // Citations are saved in marker order, one per distinct marker number.
  const markers = [...answer.content.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1]));
  let numbers = [...new Set(markers)].sort((a, b) => a - b);
  if (numbers.length !== citations.length) {
    numbers = citations.map((citation, index) => index + 1);
  }

  return citations.map((citation, index) => `${numbers[index]}. ${citation.title}`).join("\n");
}

function buildContent({ job, question, answer }) {
  const exportedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  return [
    `# ${job.title}`,
    "",
    `**Question:** ${question}`,
    `**Output style:** ${OUTPUT_STYLES[answer.output_style]?.label || "Chat answer"}`,
    `**Exported:** ${exportedAt}`,
    "",
    "---",
    "",
    answer.content,
    "",
    "---",
    "",
    "## Sources used",
    "",
    buildSourcesList(answer),
    "",
  ].join("\n");
}

router.get("/", async (req, res) => {
  const { supabase, job } = req;
  const messageId = req.query.message_id;

  const assistantMessages = () =>
    supabase.from("messages").select("*").eq("job_id", job.id).eq("role", "assistant");

  // The most recent answer. Also tells us whether the job has any answers at all.
  let answer = unwrap(
    await assistantMessages().order("created_at", { ascending: false }).limit(1).maybeSingle()
  );
  if (!answer) {
    throw new HttpError(404, "no_output", "This job has no results to export yet.");
  }

  if (messageId !== undefined) {
    if (!isUuid(messageId)) throw notFound("Message not found.");
    answer = unwrap(await assistantMessages().eq("id", messageId).maybeSingle());
    if (!answer) throw notFound("Message not found.");
  }

  // The question is the nearest user message before the exported answer.
  const questionRow = unwrap(
    await supabase
      .from("messages")
      .select("content")
      .eq("job_id", job.id)
      .eq("role", "user")
      .lt("created_at", answer.created_at)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
  );

  res.json({
    filename: buildFilename(job.title, answer.output_style),
    mime_type: "text/markdown",
    content: buildContent({ job, question: questionRow ? questionRow.content : "", answer }),
  });
});

module.exports = router;
