// The answer engine. All answer logic lives in this one file.
//
// answerQuestion({ question, sources, outputStyle, history })
//   -> { content, engine, citations }
//
// - sources: [{ id, title, content }], oldest first. The first one is [1].
// - history: recent saved messages [{ role, content }], oldest first.
//
// If ANTHROPIC_API_KEY is set, Claude writes the answer. Otherwise, or if the
// Claude call fails or refuses, the built-in engine writes it.

const { OUTPUT_STYLES } = require("./outputStyles");

const NOT_COVERED = "The sources in this job do not cover that question.";

// ---------------------------------------------------------------------------
// Citations (same for both engines)
// ---------------------------------------------------------------------------

// Finds every [n] marker that points at a real source. One entry per source,
// ordered by n.
function buildCitations(content, sources) {
  const numbers = new Set();
  for (const match of content.matchAll(/\[(\d+)\]/g)) {
    const n = Number(match[1]);
    if (n >= 1 && n <= sources.length) numbers.add(n);
  }
  return [...numbers]
    .sort((a, b) => a - b)
    .map((n) => ({ source_id: sources[n - 1].id, title: sources[n - 1].title }));
}

// ---------------------------------------------------------------------------
// Claude engine
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are the research assistant inside Jobbook, a tool where each piece of work is a "job" holding a set of numbered sources.

Rules:
- Answer only from the numbered sources you are given. Do not use outside knowledge.
- Mark each claim with the number of the source it came from, in square brackets, for example [1]. Use one number per pair of brackets. If a claim rests on two sources, write [1] [2].
- If the sources do not cover the question, reply with exactly one sentence starting "The sources in this job do not cover" and use no markers.
- Write in Markdown.
- Follow the requested output style exactly.
- Add no preamble and no closing remarks. Start with the answer itself.`;

let anthropic = null;

// Built only when it is first needed, and only when ANTHROPIC_API_KEY is set.
function getAnthropicClient() {
  if (!anthropic) {
    const { Anthropic } = require("@anthropic-ai/sdk");
    anthropic = new Anthropic({ timeout: 120000, maxRetries: 1 }); // reads ANTHROPIC_API_KEY
  }
  return anthropic;
}

function buildFinalUserTurn(question, sources, outputStyle) {
  const style = OUTPUT_STYLES[outputStyle];
  const sourceBlocks = sources.map((source, index) => {
    const title = source.title.replace(/"/g, "&quot;");
    return `<source index="${index + 1}" title="${title}">\n${source.content}\n</source>`;
  });
  return [
    ...sourceBlocks,
    `Output style: ${style.label}. ${style.shape}`,
    `Question: ${question}`,
  ].join("\n\n");
}

async function askClaude(question, sources, outputStyle, history) {
  const client = getAnthropicClient();

  // The conversation must start with a user message.
  const turns = history.map(({ role, content }) => ({ role, content }));
  if (turns.length > 0 && turns[0].role === "assistant") turns.shift();

  const response = await client.beta.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system: SYSTEM_PROMPT,
    messages: [...turns, { role: "user", content: buildFinalUserTurn(question, sources, outputStyle) }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error('Claude stopped with stop_reason "refusal".');
  }

  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
  if (!text) throw new Error("Claude returned no text.");
  return text;
}

// ---------------------------------------------------------------------------
// Built-in engine: no outside calls, same answer every time for the same input
// ---------------------------------------------------------------------------

const MAX_PASSAGES = 5;
const SHORT_PARAGRAPH = 280; // a paragraph this short stays whole; longer ones are split into sentences
const MAX_PASSAGE_LENGTH = 400;
const MIN_PASSAGE_WORDS = 4; // skips headings such as "Service standards"

const FILLER_WORDS = new Set(
  `the and for are was were been being has have had does did doing not but nor yet
   you your yours our ours their theirs his her hers its they them she him who whom whose
   what which when where why how that this these those there here with without from into
   onto over under about above below between among through during before after again
   can could should would will shall may might must any all some each every more most
   much many few than then also just only very such per via out off too both either
   neither own same other another tell say says said give show list name get got make
   made please thanks thank let lets know want need`.split(/\s+/)
);

const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

// Folds simple plurals so "fees" matches "fee" and "policies" matches "policy".
function stem(word) {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

// The question's useful words: three letters or longer, no filler, no repeats.
function keywordsOf(question) {
  const seen = new Set();
  const keywords = [];
  for (const word of wordsOf(question)) {
    if (word.length < 3 || FILLER_WORDS.has(word)) continue;
    const key = stem(word);
    if (seen.has(key)) continue;
    seen.add(key);
    keywords.push({ word, key });
  }
  return keywords;
}

// Tidies text taken from a source or typed by the user so it sits safely
// inside the answer: one line, no stray Markdown, and no "[3]" of its own
// that could be mistaken for a citation marker.
function clean(text) {
  return text
    .replace(/\[(\d+)\]/g, "($1)")
    .replace(/\*\*|__|`/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const HEADING_OR_RULE = /^(#{1,6}\s|([-*_=])\2{2,}\s*$)/;
const LIST_MARKER = /^(?:[-*+•]|\d{1,3}[.)])\s+/;
const ABBREVIATION = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|No|Ltd|Inc|vs|etc|approx|e\.g|i\.e)|\b[A-Z])\.$/;

function splitSentences(text) {
  const pieces = text.split(/(?<=[.!?]["')\]]?)\s+(?=["'(\[]?[\p{Lu}\p{N}])/u);
  const sentences = [];
  for (const piece of pieces) {
    const last = sentences[sentences.length - 1];
    if (last && ABBREVIATION.test(last)) {
      sentences[sentences.length - 1] = `${last} ${piece}`; // "Dr. Shah" is not two sentences
    } else {
      sentences.push(piece);
    }
  }
  return sentences;
}

function shorten(text) {
  if (text.length <= MAX_PASSAGE_LENGTH) return text;
  const cut = text.slice(0, MAX_PASSAGE_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

// Step 1. Split a source into passages: sentences or short paragraphs.
function splitIntoPassages(content) {
  const passages = [];
  const blocks = content.replace(/\r\n?/g, "\n").split(/\n\s*\n/);

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((line) => line.trim().replace(/^>\s*/, ""))
      .filter((line) => line && !HEADING_OR_RULE.test(line));
    if (lines.length === 0) continue;

    // A list gives one passage per item. Anything else is one paragraph.
    const isList = lines.some((line) => LIST_MARKER.test(line));
    const chunks = isList ? lines.map((line) => line.replace(LIST_MARKER, "")) : [lines.join(" ")];

    for (const chunk of chunks) {
      const text = clean(chunk);
      if (!text) continue;
      const parts = text.length <= SHORT_PARAGRAPH ? [text] : splitSentences(text);
      passages.push(...parts.map(shorten));
    }
  }

  const substantial = passages.filter((passage) => wordsOf(passage).length >= MIN_PASSAGE_WORDS);
  return substantial.length > 0 ? substantial : passages;
}

// Steps 2 and 3. Score every passage by how many question words it contains
// and keep up to five that score at least one, best first.
function pickPassages(question, sources) {
  const keywords = keywordsOf(question);
  const seenText = new Set();
  const scored = [];

  sources.forEach((source, sourceIndex) => {
    const ranks = {}; // how many passages from this source already have each score
    for (const text of splitIntoPassages(source.content)) {
      const textKey = text.toLowerCase();
      if (seenText.has(textKey)) continue;
      seenText.add(textKey);

      const passageWords = new Set(wordsOf(text).map(stem));
      const matched = keywords.filter((keyword) => passageWords.has(keyword.key));
      if (matched.length === 0) continue;

      const score = matched.length;
      ranks[score] = (ranks[score] || 0) + 1;
      scored.push({
        text,
        n: sourceIndex + 1,
        title: clean(source.title),
        score,
        rank: ranks[score],
        matched: matched.map((keyword) => keyword.word),
      });
    }
  });

  // Best score first. Ties take turns between sources (each source's first
  // match, then each source's second match), earlier sources first.
  scored.sort((a, b) => b.score - a.score || a.rank - b.rank || a.n - b.n);
  return scored.slice(0, MAX_PASSAGES);
}

// --- Step 5. Lay the passages out in the requested style. ---

const withoutEndMark = (text) => text.replace(/[.;:,]+$/, "");

// "Passage text [1]." — reads as a sentence in a paragraph.
const asSentence = (passage) =>
  /[?!…]$/.test(passage.text)
    ? `${passage.text} [${passage.n}]`
    : `${withoutEndMark(passage.text)} [${passage.n}].`;

// "- Passage text [1]"
const asBullet = (passage) => `- ${withoutEndMark(passage.text)} [${passage.n}]`;

const joinWithAnd = (items) =>
  items.length <= 1
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

// The distinct sources behind the kept passages, in source order.
function sourcesBehind(passages) {
  const byNumber = new Map();
  for (const passage of passages) byNumber.set(passage.n, passage.title);
  return [...byNumber.entries()].sort((a, b) => a[0] - b[0]).map(([n, title]) => ({ n, title }));
}

function layoutSummary(passages) {
  if (passages.length <= 3) return passages.map(asSentence).join(" ");
  return [
    passages.slice(0, 3).map(asSentence).join(" "),
    passages.slice(3).map(asSentence).join(" "),
  ].join("\n\n");
}

function layoutBulletPoints(passages) {
  return passages.map(asBullet).join("\n");
}

function layoutBriefingDoc(passages) {
  const used = sourcesBehind(passages);
  const count = passages.length === 1 ? "one passage" : `${passages.length} passages`;
  const verb = passages.length === 1 ? "bears" : "bear";
  const where = joinWithAnd(used.map((source) => `"${source.title}" [${source.n}]`));

  const nextSteps = used.map(
    (source) => `- Read "${source.title}" in full to confirm the detail behind these points [${source.n}]`
  );
  nextSteps.push("- Ask a narrower follow-up question on any point that needs more detail");

  return [
    "## Overview",
    "",
    `The sources in this job hold ${count} that ${verb} on this question, drawn from ${where}.`,
    "",
    "## Key points",
    "",
    ...passages.map(asBullet),
    "",
    "## What to do next",
    "",
    ...nextSteps,
  ].join("\n");
}

const FAQ_OPENERS = ["What does", "What else does", "What more does", "What further detail does"];

function layoutFaq(passages, question) {
  const tidy = clean(question).replace(/^#+\s*/, "").replace(/[?.!\s]+$/, "");
  const asked = tidy.charAt(0).toUpperCase() + tidy.slice(1);
  const timesUsed = {}; // per source, so no two headings read the same

  const pairs = passages.map((passage, index) => {
    let heading = `${asked}?`;
    if (index > 0) {
      const opener = FAQ_OPENERS[timesUsed[passage.n] || 0] || FAQ_OPENERS[FAQ_OPENERS.length - 1];
      timesUsed[passage.n] = (timesUsed[passage.n] || 0) + 1;
      heading = `${opener} "${passage.title}" say about ${joinWithAnd(passage.matched.slice(0, 3))}?`;
    }
    return `### ${heading}\n\n${asSentence(passage)}`;
  });

  return pairs.join("\n\n");
}

function askBuiltin(question, sources, outputStyle) {
  const passages = pickPassages(question, sources);
  if (passages.length === 0) return NOT_COVERED; // step 4

  switch (outputStyle) {
    case "bullet_points":
      return layoutBulletPoints(passages);
    case "briefing_doc":
      return layoutBriefingDoc(passages);
    case "faq":
      return layoutFaq(passages, question);
    default:
      return layoutSummary(passages);
  }
}

// ---------------------------------------------------------------------------
// The one function this file exposes
// ---------------------------------------------------------------------------

async function answerQuestion({ question, sources, outputStyle, history = [] }) {
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const content = await askClaude(question, sources, outputStyle, history);
      return { content, engine: "claude", citations: buildCitations(content, sources) };
    } catch (err) {
      const status = err.status ? ` (status ${err.status})` : "";
      console.error(`Claude engine failed${status}: ${err.message} Using the built-in engine.`);
    }
  }

  const content = askBuiltin(question, sources, outputStyle);
  return { content, engine: "builtin", citations: buildCitations(content, sources) };
}

module.exports = { answerQuestion };
