const express = require("express");
const { complete } = require("../lib/claude");
const { grounded, retrieve, spread, NO_EVIDENCE } = require("../lib/answerEngine");
const {
  HttpError,
  invalid,
  isUuid,
  notFound,
  requiredText,
  sinceClear,
  unwrap,
} = require("../lib/http");
const router = express.Router();

// Both formats are written for a reader who was not in the conversation, so
// they must not talk about "the excerpts" or about what the chat left out.
const READER =
  "Write for someone who has not seen the conversation. Do not mention the evidence, the excerpts, the conversation, or what the sources leave out.";

// Every type is of one of two kinds. needs_chat true: built from the chat
// answer the user selected. needs_chat false: built from the project's
// sources, with no chat. A type whose kind is unknown needs a chat answer.
//
// The slide layout below is what the client relies on to draw slides and to
// build the PowerPoint file: "# " is the deck title, each "## " starts a slide.
const builtins = [
  {
    id: "presentation",
    title: "Presentation",
    needs_chat: false,
    instructions: [
      "Write a slide deck in Markdown.",
      "First line: '# ' and the deck title, at most 8 words, with no reference number.",
      "Then 5 to 8 slides. Each slide starts with a '## ' heading of at most 8 words that states the slide's point. Do not number the slides and do not write 'Slide 1:'.",
      "Under each heading put 2 to 4 '- ' bullets. Each bullet is one idea in at most 16 words. It ends with its reference number, with no full stop after the number.",
      "Order the slides as a story: why the topic matters, the main points one per slide, then a last slide headed '## Key takeaways'.",
      "No text outside the title, the headings and the bullets.",
      READER,
    ].join(" "),
  },
  {
    id: "summary",
    title: "Summary",
    needs_chat: false,
    instructions: [
      "Write a summary of at most 250 words in Markdown.",
      "First line: '## ' and a heading that names the subject, with no reference number.",
      "Then one sentence in bold with the single most important takeaway.",
      "Then '### Key points' with 3 to 5 '- ' bullets of one sentence each.",
      "Then '### In more detail' with 2 or 3 short paragraphs that explain the key points.",
      "Use plain words and short sentences.",
      READER,
    ].join(" "),
  },
  {
    id: "email",
    title: "Email",
    needs_chat: true,
    instructions: "Draft a subject line and a concise email body.",
  },
];
const TYPE_COLUMNS = "id,title,instructions,needs_chat";

router.get("/types", async (req, res) => {
  const custom = unwrap(
    await req.supabase
      .from("output_types")
      .select(TYPE_COLUMNS)
      .eq("job_id", req.job.id)
      .order("title"),
  );
  res.json([...builtins, ...custom]);
});
router.post("/types/draft", async (req, res) => {
  const brief = requiredText(req.body?.brief, "Description", 2000);
  const draft = await complete(
    "CREATOR",
    "Design a reusable document template. Return only a JSON object with title (under 80 characters), instructions (under 2000 characters) specifying audience, sections and tone, and needs_chat (true or false). Set needs_chat to true when the document answers or reacts to one discussion, such as a reply or an email about a decision. Set it to false when the document describes the source material as a whole, such as an overview, a report or a briefing. Follow the user's requested revisions.",
    { brief },
  );
  try {
    const obj = JSON.parse(draft.replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/g, ""));
    res.json({
      title: requiredText(obj.title, "Title", 80),
      instructions: requiredText(obj.instructions, "Instructions", 2000),
      // Only a suggestion: the user sees it and can change it before saving.
      needs_chat: obj.needs_chat !== false,
    });
  } catch {
    throw new HttpError(
      502,
      "invalid_draft",
      "The creator returned an incomplete template. Try again.",
    );
  }
});
router.post("/types", async (req, res) => {
  const title = requiredText(req.body?.title, "Title", 80);
  const instructions = requiredText(req.body?.instructions, "Instructions", 2000);
  // Left out means true. Anything else that is not true or false, null
  // included, is refused below.
  const needs_chat = req.body?.needs_chat === undefined ? true : req.body.needs_chat;
  if (typeof needs_chat !== "boolean")
    throw invalid("Say whether this type needs a chat answer: true or false.");
  if (builtins.some((type) => type.title.toLowerCase() === title.toLowerCase()))
    throw invalid("Choose a different type name.");
  const result = await req.supabase
    .from("output_types")
    .insert({ job_id: req.job.id, title, instructions, needs_chat })
    .select(TYPE_COLUMNS)
    .single();
  if (result.error?.code === "23505") throw invalid("That type name already exists.");
  res.status(201).json(unwrap(result));
});
router.get("/outputs", async (req, res) => {
  res.json(
    unwrap(
      await req.supabase
        .from("outputs")
        .select("*")
        .eq("job_id", req.job.id)
        .order("created_at", { ascending: false }),
    ),
  );
});
router.post("/outputs", async (req, res) => {
  const { type_id, message_id } = req.body || {};
  let type = builtins.find((t) => t.id === type_id);
  if (!type && isUuid(type_id))
    type = unwrap(
      await req.supabase
        .from("output_types")
        .select("*")
        .eq("job_id", req.job.id)
        .eq("id", type_id)
        .maybeSingle(),
    );
  if (!type) throw notFound("Output type not found.");
  // In the order they were added, so the passages of an output built from the
  // sources come in the same order every time.
  const sources = unwrap(
    await req.supabase
      .from("sources")
      .select("id,title,content,sections")
      .eq("job_id", req.job.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  );

  // Built from the sources: every source in the project, and nothing from the
  // chat. A message_id that was sent is ignored, and the output belongs to no
  // chat answer.
  if (type.needs_chat === false) {
    if (!sources.length) throw invalid("Add a source first.");
    // No chunking settings here: those belong to the chat.
    const evidence = spread(sources);
    const answer = await grounded("OUTPUT", { format: type.instructions }, evidence);
    if (answer.content === NO_EVIDENCE) throw invalid("The sources do not support this output.");
    const result = unwrap(
      await req.supabase
        .from("outputs")
        .insert({ job_id: req.job.id, message_id: null, title: type.title, ...answer })
        .select("*")
        .single(),
    );
    return res.status(201).json(result);
  }

  // Built from a chat answer: the conversation that ends at the selected one.
  if (!isUuid(message_id)) throw invalid("Select a chat answer first.");
  const message = unwrap(
    await req.supabase
      .from("messages")
      .select("*")
      .eq("job_id", req.job.id)
      .eq("id", message_id)
      .eq("role", "assistant")
      .maybeSingle(),
  );
  if (!message) throw notFound("Chat answer not found.");
  const byId = new Map(sources.map((s) => [s.id, s]));
  // Turns from before the conversation was cleared are left out.
  const recent = unwrap(
    await sinceClear(
      req.supabase.from("messages").select("role,content,citations").eq("job_id", req.job.id),
      req.job,
    )
      .lte("created_at", message.created_at)
      .order("created_at", { ascending: false })
      .limit(10),
  );
  const refs = new Map();
  for (const turn of recent) {
    for (const citation of turn.citations || []) {
      const source = byId.get(citation.source_id);
      if (!source) continue;
      const passages = citation.excerpt ? [citation] : retrieve([source], turn.content).slice(0, 2);
      for (const ref of passages) {
        if (source.content.slice(ref.start, ref.end) === ref.excerpt)
          refs.set(`${ref.source_id}/${ref.start}`, ref);
      }
    }
  }
  if (!refs.size || !message.citations?.some((ref) => byId.has(ref.source_id)))
    throw invalid("This answer has no remaining source evidence. Ask a new question.");
  const evidence = [...refs.values()].slice(0, 12).map((ref, i) => ({ ...ref, number: i + 1 }));
  const conversation = recent
    .reverse()
    .map(({ role, content }) => ({ role, content: content.replace(/\[\d+\]/g, "") }));
  const answer = await grounded("OUTPUT", { format: type.instructions, conversation }, evidence);
  if (answer.content === NO_EVIDENCE) throw invalid("The sources do not support this output.");
  const result = unwrap(
    await req.supabase
      .from("outputs")
      .insert({ job_id: req.job.id, message_id, title: type.title, ...answer })
      .select("*")
      .single(),
  );
  res.status(201).json(result);
});
module.exports = router;
