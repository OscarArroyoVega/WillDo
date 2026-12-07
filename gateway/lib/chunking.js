// Chunking: how a source is cut into passages ("chunks") before the search
// picks the ones to send to the model. The browser sends ids and numbers from
// the lists below; anything else is refused or replaced by the default.
//
// Every chunk is an exact piece of the source text, given as [start, end], so
// a reference can always be shown inside the original.
//
// Each method lists its own settings in `params`. Only those are shown for it
// in the chat settings, and only those change how it cuts.

const METHODS = [
  {
    id: "fixed",
    label: "Fixed size",
    note: "Cuts every so many characters, wherever that falls. Neighbouring chunks overlap.",
    params: ["size", "overlap"],
  },
  {
    id: "sentence",
    label: "By sentence",
    note: "Packs whole sentences together up to the chunk size. Neighbouring chunks overlap.",
    params: ["size", "overlap"],
  },
  {
    id: "paragraph",
    label: "By paragraph",
    note: "Packs whole paragraphs together up to the chunk size.",
    params: ["size"],
  },
  {
    id: "recursive",
    label: "Recursive",
    note: "Cuts at paragraph breaks first, then lines, then sentences, then words, until every chunk fits.",
    params: ["size"],
  },
  {
    id: "structure",
    label: "By document structure",
    note: "One chunk per heading, file, table row or transcript section. A part that is too long is cut recursively.",
    params: ["size"],
  },
  {
    id: "topic",
    label: "By topic",
    note: "Starts a new chunk where the wording shifts. It compares words, not meanings, so it only approximates semantic chunking.",
    params: ["size", "sensitivity"],
  },
];
// Chunk size in characters and overlap in percent of the size. Sensitivity is
// for "By topic": how small a shift in wording starts a new chunk; `depth` is
// how far below the usual likeness a gap must fall, in standard deviations.
// PASSAGES is how many chunks go to the model, whatever the method.
const SIZES = [300, 500, 750, 1000, 1500, 2000, 3000, 4000];
const OVERLAPS = [0, 10, 20, 30, 50];
const SENSITIVITIES = [
  { id: "low", label: "Low: fewer, longer chunks", depth: 1 },
  { id: "medium", label: "Medium", depth: 0.5 },
  { id: "high", label: "High: more, shorter chunks", depth: 0 },
];
const PASSAGES = [4, 8, 12, 16, 20];
const DEFAULTS = { method: "fixed", size: 1000, overlap: 20, sensitivity: "medium", passages: 12 };

// A full, valid set of settings. Missing or unknown values become defaults.
function normalize(settings) {
  const given = settings || {};
  const pick = (list, value, fallback) => (list.includes(value) ? value : fallback);
  return {
    method: pick(
      METHODS.map((method) => method.id),
      given.method,
      DEFAULTS.method,
    ),
    size: pick(SIZES, given.size, DEFAULTS.size),
    overlap: pick(OVERLAPS, given.overlap, DEFAULTS.overlap),
    sensitivity: pick(
      SENSITIVITIES.map((level) => level.id),
      given.sensitivity,
      DEFAULTS.sensitivity,
    ),
    passages: pick(PASSAGES, given.passages, DEFAULTS.passages),
  };
}

// --- Cutting. All positions below are inside `text`, one section of a source.

const BREAKS = {
  paragraph: /\n\s*\n/g,
  line: /\n/g,
  // The end of a sentence, or a blank line (so a heading is not glued to the
  // sentence after it).
  sentence: /[.!?。！？…]+["'”’)\]]*\s+|\n\s*\n/g,
  word: /\s+/g,
};
const LEVELS = ["paragraph", "line", "sentence", "word"];

// The pieces of text[a, b) that end at each break of the given kind.
function pieces(text, a, b, kind) {
  const out = [];
  let from = a;
  for (const gap of text.slice(a, b).matchAll(BREAKS[kind])) {
    const to = a + gap.index + gap[0].length;
    if (to > from) out.push([from, to]);
    from = to;
  }
  if (from < b) out.push([from, b]);
  return out;
}

// Windows of `size` characters in text[a, b), each starting `step` after the
// one before.
//
// Some characters, emoji among them, are stored as two string units. A cut
// between the two leaves half a character on each side, which cannot be saved
// in the database or sent to the model. Such a cut moves back by one, so a
// window can be one unit shorter than `size` and is never longer.
function windows(text, a, b, size, step) {
  const high = (i) => text.charCodeAt(i) >= 0xd800 && text.charCodeAt(i) <= 0xdbff;
  const low = (i) => text.charCodeAt(i) >= 0xdc00 && text.charCodeAt(i) <= 0xdfff;
  const whole = (i) => (i > a && i < b && low(i) && high(i - 1) ? i - 1 : i);
  const out = [];
  let start = a;
  while (start < b) {
    const end = whole(Math.min(start + size, b));
    out.push([start, end]);
    if (end === b) break;
    start = whole(start + step);
  }
  return out;
}

// Joins neighbouring pieces into chunks of up to `size`. With `overlap`, a
// chunk starts again with the last pieces of the one before, as long as they
// fit in that many characters. A piece too long on its own goes to `tooLong`.
function pack(list, size, overlap, tooLong) {
  const out = [];
  let i = 0;
  while (i < list.length) {
    const [a, b] = list[i];
    if (b - a > size) {
      out.push(...tooLong(a, b));
      i += 1;
      continue;
    }
    let j = i;
    while (j + 1 < list.length && list[j + 1][1] - a <= size) j += 1;
    out.push([a, list[j][1]]);
    if (j + 1 >= list.length) break;
    let next = j + 1;
    while (next - 1 > i && list[j][1] - list[next - 1][0] <= overlap) next -= 1;
    i = next;
  }
  return out;
}

// Cuts text[a, b) at the biggest natural breaks that make every chunk fit:
// paragraphs first, then lines, sentences and words (from `level` on).
function recursive(text, a, b, size, level = 0) {
  if (b - a <= size) return [[a, b]];
  if (level >= LEVELS.length) return windows(text, a, b, size, size);
  const list = pieces(text, a, b, LEVELS[level]);
  if (list.length <= 1) return recursive(text, a, b, size, level + 1);
  return pack(list, size, 0, (x, y) => recursive(text, x, y, size, level + 1));
}

// The words of a sentence that carry meaning, for comparing wording.
const words = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []);

// Cuts where the wording shifts: for every gap between two sentences, compare
// the words of the three sentences before with the three after. A gap whose
// likeness is a clear dip is a change of topic. (This is the idea behind the
// TextTiling method. Real semantic chunking compares meanings with an
// embedding model, which this server does not use.)
function topics(text, size, sensitivity) {
  const sentences = pieces(text, 0, text.length, "sentence");
  if (sentences.length < 6) return recursive(text, 0, text.length, size);
  const bags = sentences.map(([a, b]) => words(text.slice(a, b)));
  const merged = (from, to) => {
    const all = new Set();
    for (let i = Math.max(0, from); i <= Math.min(bags.length - 1, to); i += 1)
      for (const word of bags[i]) all.add(word);
    return all;
  };
  // likeness[g] is for the gap after sentence g.
  const likeness = [];
  for (let g = 0; g < sentences.length - 1; g += 1) {
    const left = merged(g - 2, g);
    const right = merged(g + 1, g + 3);
    let shared = 0;
    for (const word of left) if (right.has(word)) shared += 1;
    likeness.push(left.size && right.size ? shared / Math.sqrt(left.size * right.size) : 0);
  }
  const mean = likeness.reduce((sum, value) => sum + value, 0) / likeness.length;
  const spread = Math.sqrt(
    likeness.reduce((sum, value) => sum + (value - mean) ** 2, 0) / likeness.length,
  );
  const { depth } = SENSITIVITIES.find((level) => level.id === sensitivity) || SENSITIVITIES[1];
  const dip = mean - spread * depth;
  // Group the sentences between two dips.
  const groups = [[sentences[0]]];
  for (let g = 0; g < likeness.length; g += 1) {
    const before = g > 0 ? likeness[g - 1] : Infinity;
    const after = g + 1 < likeness.length ? likeness[g + 1] : Infinity;
    const cut = likeness[g] < dip && likeness[g] <= before && likeness[g] <= after;
    if (cut) groups.push([]);
    groups.at(-1).push(sentences[g + 1]);
  }
  const out = [];
  for (const group of groups) {
    const a = group[0][0];
    const b = group.at(-1)[1];
    const last = out.at(-1);
    // A very short topic joins the one before it when the two fit together.
    if (last && b - a < 150 && b - last[0] <= size) last[1] = b;
    else if (b - a <= size) out.push([a, b]);
    else out.push(...pack(group, size, 0, (x, y) => recursive(text, x, y, size, 3)));
  }
  return out;
}

// One part per Markdown heading. A section with no headings is one part.
function structure(text, size) {
  const starts = [0];
  for (const heading of text.matchAll(/^#{1,6}\s+\S.*$/gm))
    if (heading.index > 0) starts.push(heading.index);
  const out = [];
  starts.forEach((a, i) => {
    const b = i + 1 < starts.length ? starts[i + 1] : text.length;
    out.push(...recursive(text, a, b, size));
  });
  return out;
}

// The [start, end] of every chunk in one section of a source, as positions in
// the whole source. `plan` comes from normalize().
function chunks(content, section, plan) {
  const text = content.slice(section.start, section.end);
  const { size } = plan;
  const overlap = Math.round((size * plan.overlap) / 100);
  let spans;
  if (plan.method === "fixed") spans = windows(text, 0, text.length, size, size - overlap);
  else if (plan.method === "sentence")
    spans = pack(pieces(text, 0, text.length, "sentence"), size, overlap, (a, b) =>
      recursive(text, a, b, size, 3),
    );
  else if (plan.method === "paragraph")
    spans = pack(pieces(text, 0, text.length, "paragraph"), size, 0, (a, b) =>
      recursive(text, a, b, size, 1),
    );
  else if (plan.method === "recursive") spans = recursive(text, 0, text.length, size);
  else if (plan.method === "structure") spans = structure(text, size);
  else spans = topics(text, size, plan.sensitivity);

  // Drop the white space around each chunk, and chunks that were only that.
  const out = [];
  for (let [a, b] of spans) {
    while (a < b && /\s/.test(text[a])) a += 1;
    while (b > a && /\s/.test(text[b - 1])) b -= 1;
    if (b > a) out.push([section.start + a, section.start + b]);
  }
  return out;
}

module.exports = {
  METHODS,
  SIZES,
  OVERLAPS,
  SENSITIVITIES,
  PASSAGES,
  DEFAULTS,
  normalize,
  chunks,
};
