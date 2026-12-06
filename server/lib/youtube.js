// YouTube sources. The project owner supplies the video link. The transcript
// is fetched from YouTube (see youtubeCaptions.js), or pasted by hand when
// that is not possible. This file checks the link, reads the timestamps, and
// cuts the transcript into sections so each reference can say where in the
// video it comes from. Only the transcript text is saved, never the video.

const { invalid } = require("./http");
const { pack } = require("./connectors");
const { fetchCaptions } = require("./youtubeCaptions");

const MAX_BYTES = 240000;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

// Returns the 11-character video ID from any common YouTube link.
function parseVideoId(link) {
  const text = typeof link === "string" ? link.trim() : "";
  if (!text) throw invalid("Enter the YouTube link.");
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
  } catch {
    throw invalid("Enter a full YouTube link, such as https://www.youtube.com/watch?v=…");
  }
  const host = url.hostname.toLowerCase();
  if (!HOSTS.has(host)) throw invalid("That is not a YouTube link.");
  let id;
  if (host === "youtu.be") id = url.pathname.split("/")[1];
  else if (url.pathname === "/watch") id = url.searchParams.get("v");
  else id = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/)?.[1];
  if (!id || !VIDEO_ID.test(id))
    throw invalid("That link does not point to a single YouTube video.");
  return id;
}

const watchUrl = (id) => "https://www.youtube.com/watch?v=" + id;

// "1:02:03" → 3723. Accepts m:ss and h:mm:ss.
const toSeconds = (stamp) => stamp.split(":").reduce((total, part) => total * 60 + Number(part), 0);

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const STAMP = /^[[(]?((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[.,]\d{1,3})?[\])]?/;
const CUE = /-->/; // subtitle files: "00:00:01,000 --> 00:00:04,000"

// Reads a transcript as copied from YouTube's "Show transcript" panel, or the
// text of a subtitle file. Returns [{ seconds, text }]. seconds is null when
// the transcript has no timestamps.
function parseTranscript(raw) {
  const rows = String(raw).replace(/\r/g, "").split("\n").map((row) => row.trim());
  const lines = [];
  let seconds = null;
  rows.forEach((row, index) => {
    if (!row || row === "WEBVTT") return;
    if (/^\d+$/.test(row) && CUE.test(rows[index + 1] || "")) return; // subtitle cue number
    const stamp = row.match(STAMP);
    if (stamp) {
      seconds = toSeconds(stamp[1]);
      if (CUE.test(row)) return;
      row = row.slice(stamp[0].length).replace(/^[\s\-–—:|]+/, "");
      if (!row) return;
    }
    lines.push({ seconds, text: row.replace(/\s+/g, " ") });
  });
  return lines;
}

// Groups transcript lines into sections of roughly one passage each. Long
// videos get larger sections so a snapshot never passes 100 entries.
function toEntries(lines) {
  const total = lines.reduce((sum, line) => sum + line.text.length + 1, 0);
  const target = Math.max(900, Math.ceil(total / 90));
  const timed = lines.some((line) => line.seconds !== null);
  const entries = [];
  let words = [];
  let size = 0;
  let startedAt = null;
  const flush = () => {
    if (!words.length) return;
    const locator = timed
      ? "Transcript at " + formatTime(startedAt ?? 0)
      : "Transcript part " + (entries.length + 1);
    entries.push({ locator, text: words.join(" ") });
    words = [];
    size = 0;
  };
  for (const line of lines) {
    if (!words.length) startedAt = line.seconds;
    words.push(line.text);
    size += line.text.length + 1;
    if (size >= target) flush();
  }
  flush();
  return entries;
}

// Asks YouTube's public embed service for the video's title. This is the
// service websites use to show a video card. It returns no video content.
async function lookupVideo(id) {
  try {
    const response = await fetch(
      "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(watchUrl(id)),
      { signal: AbortSignal.timeout(6000) },
    );
    if (response.status === 400 || response.status === 404) return { found: false };
    if (response.ok) {
      const data = await response.json();
      if (typeof data.title === "string" && data.title.trim())
        return { found: true, title: data.title.trim().slice(0, 200) };
    }
  } catch {
    /* The title is a convenience. The import still works without it. */
  }
  return { found: null };
}

const TOO_LONG = "This transcript is too long. A source holds up to 240 KB of text, about four hours of speech.";

// Builds the row to save for an approved YouTube source. With only a link,
// the transcript is fetched from YouTube. With a pasted transcript, nothing
// is fetched except the video's title.
async function youtubeSource(input) {
  const id = parseVideoId(input?.url);
  const pasted = typeof input?.transcript === "string" ? input.transcript : "";
  let title;
  let lines;
  if (pasted.trim()) {
    if (Buffer.byteLength(pasted) > MAX_BYTES) throw invalid(TOO_LONG);
    lines = parseTranscript(pasted);
    if (!lines.length)
      throw invalid("No transcript text was found. Paste the spoken text, not only the timestamps.");
    const video = await lookupVideo(id);
    if (video.found === false) throw invalid("YouTube has no public video at that link.");
    title = video.title;
  } else {
    const captions = await fetchCaptions(id);
    title = captions.title;
    lines = captions.lines;
    const bytes = lines.reduce((sum, line) => sum + Buffer.byteLength(line.text) + 1, 0);
    if (bytes > MAX_BYTES - 500) throw invalid(TOO_LONG);
  }
  return {
    title: title || "YouTube video " + id,
    kind: "youtube",
    connector_id: "youtube:" + id,
    url: watchUrl(id),
    ...pack(toEntries(lines)),
  };
}

module.exports = { parseVideoId, parseTranscript, toEntries, formatTime, lookupVideo, youtubeSource };
