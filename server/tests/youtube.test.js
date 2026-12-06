const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { parseVideoId, parseTranscript, toEntries, youtubeSource } = require("../lib/youtube");
const { pickTrack } = require("../lib/youtubeCaptions");
const { retrieve } = require("../lib/answerEngine");

const ID = "jNQXAC9IVRw";
const PANEL = "0:00\nAll right, so here we are in front of the elephants.\n0:05\nThe cool thing about these guys is that they have really long trunks.\n0:12\nAnd that's pretty much all there is to say.";

// Stands in for YouTube's title lookup, so the tests never use the network.
function fakeTitleLookup(t, status = 200, title = "Me at the zoo") {
  t.mock.method(global, "fetch", async (url) => {
    assert.match(String(url), /^https:\/\/www\.youtube\.com\/oembed\?/);
    return status === 200 ? Response.json({ title }) : new Response("", { status });
  });
}

test("every common YouTube link shape gives the same video ID", () => {
  for (const link of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID}&t=42s&list=PL123`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `  https://youtu.be/${ID}  `,
  ])
    assert.equal(parseVideoId(link), ID, link);
});

test("links that are not a single YouTube video are rejected", () => {
  for (const link of [
    "",
    "not a link",
    "https://vimeo.com/123456",
    "https://youtube.com.example.org/watch?v=" + ID,
    "https://www.youtube.com/playlist?list=PL123",
    "https://www.youtube.com/@channel",
    "https://www.youtube.com/watch?v=short",
    null,
  ])
    assert.throws(() => parseVideoId(link), (err) => err.code === "validation_error", String(link));
});

test("a transcript copied from YouTube keeps its timestamps", () => {
  const lines = parseTranscript(PANEL);
  assert.deepEqual(
    lines.map((line) => line.seconds),
    [0, 5, 12],
  );
  assert.equal(lines[1].text, "The cool thing about these guys is that they have really long trunks.");
});

test("same-line timestamps, hour marks and subtitle files are understood", () => {
  assert.deepEqual(parseTranscript("[1:02:03] Closing remarks\n(0:07) - Hello"), [
    { seconds: 3723, text: "Closing remarks" },
    { seconds: 7, text: "Hello" },
  ]);
  const subtitles = "WEBVTT\n\n1\n00:00:01,000 --> 00:00:04,000\nFirst line\n\n2\n00:01:05.500 --> 00:01:08.000\nSecond line";
  assert.deepEqual(parseTranscript(subtitles), [
    { seconds: 1, text: "First line" },
    { seconds: 65, text: "Second line" },
  ]);
  assert.deepEqual(parseTranscript("Just words.\nNo times."), [
    { seconds: null, text: "Just words." },
    { seconds: null, text: "No times." },
  ]);
});

test("a reference points to the moment in the video and the exact words", async (t) => {
  fakeTitleLookup(t);
  const sentence = "The launch moved to the ninth of May because the supplier was late. ";
  const transcript = Array.from({ length: 60 }, (_, i) => `${Math.floor((i * 20) / 60)}:${String((i * 20) % 60).padStart(2, "0")}\n${i === 45 ? "Elephants have really long trunks. " : sentence}`).join("\n");
  const source = await youtubeSource({ url: "https://youtu.be/" + ID, transcript });
  assert.equal(source.title, "Me at the zoo");
  assert.equal(source.kind, "youtube");
  assert.equal(source.url, "https://www.youtube.com/watch?v=" + ID);
  assert.equal(source.connector_id, "youtube:" + ID);
  assert.ok(source.sections.length > 1);
  const [ref] = retrieve([{ id: "s", ...source }], "elephants trunks");
  assert.match(ref.locator, /^Transcript at \d+:\d{2}$/);
  assert.match(ref.excerpt, /Elephants have really long trunks/);
  assert.equal(source.content.slice(ref.start, ref.end), ref.excerpt);
});

test("a long video still fits in one snapshot", () => {
  const lines = Array.from({ length: 6000 }, (_, i) => ({ seconds: i * 3, text: "word ".repeat(7).trim() }));
  const entries = toEntries(lines);
  assert.ok(entries.length <= 100, String(entries.length));
  assert.equal(entries[0].locator, "Transcript at 0:00");
  assert.match(entries.at(-1).locator, /^Transcript at \d:\d{2}:\d{2}$/);
  assert.equal(toEntries([{ seconds: null, text: "No times." }])[0].locator, "Transcript part 1");
});

test("bad input is refused with a clear message and nothing is fetched", async (t) => {
  const lookup = t.mock.method(global, "fetch", async () => Response.json({ title: "x" }));
  const url = "https://youtu.be/" + ID;
  await assert.rejects(youtubeSource({ url, transcript: "0:00\n0:05" }), /No transcript text/);
  await assert.rejects(youtubeSource({ url, transcript: "é".repeat(120001) }), /too long/);
  await assert.rejects(youtubeSource({ url: "https://example.com", transcript: PANEL }), /not a YouTube link/);
  assert.equal(lookup.mock.callCount(), 0);
});

test("a missing video is refused, and a failed title lookup does not block the import", async (t) => {
  fakeTitleLookup(t, 404);
  await assert.rejects(youtubeSource({ url: "https://youtu.be/" + ID, transcript: PANEL }), /no public video/);
  t.mock.restoreAll();
  t.mock.method(global, "fetch", async () => {
    throw new Error("offline");
  });
  const source = await youtubeSource({ url: "https://youtu.be/" + ID, transcript: PANEL });
  assert.equal(source.title, "YouTube video " + ID);
});

// Stands in for YouTube when a transcript is fetched from a link alone.
// `player` is YouTube's reply about the video; `events` is the caption file.
function fakeYouTube(t, player, events) {
  const calls = [];
  t.mock.method(global, "fetch", async (url, options = {}) => {
    const address = new URL(String(url));
    calls.push({ address, options });
    if (address.pathname === "/youtubei/v1/player") return Response.json(player);
    if (address.pathname === "/api/timedtext") return Response.json({ events });
    throw new Error("unexpected request to " + address);
  });
  return calls;
}
const track = (languageCode, kind) => ({
  languageCode,
  kind,
  baseUrl: `https://www.youtube.com/api/timedtext?v=${ID}&lang=${languageCode}${kind ? "&kind=" + kind : ""}`,
});
const playable = (tracks) => ({
  playabilityStatus: { status: "OK" },
  videoDetails: { title: "Me at the zoo" },
  captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } },
});
const EVENTS = [
  { tStartMs: 0, segs: [{ utf8: "All right, so here we are " }, { utf8: "in front of the elephants." }] },
  { tStartMs: 4000, aAppend: 1, segs: [{ utf8: "\n" }] },
  { tStartMs: 5200, segs: [{ utf8: "They have really long trunks." }] },
  { tStartMs: 9000 },
];

test("a link alone is enough: the transcript is fetched with its timestamps", async (t) => {
  const calls = fakeYouTube(t, playable([track("de"), track("en", "asr"), track("en")]), EVENTS);
  const source = await youtubeSource({ url: "https://youtu.be/" + ID });
  assert.equal(source.title, "Me at the zoo");
  assert.equal(source.kind, "youtube");
  assert.equal(source.url, "https://www.youtube.com/watch?v=" + ID);
  assert.equal(
    source.content,
    "All right, so here we are in front of the elephants. They have really long trunks.",
  );
  assert.equal(source.sections[0].locator, "Transcript at 0:00");
  assert.equal(JSON.parse(calls[0].options.body).videoId, ID);
  // Written English captions win over automatic ones and over other languages.
  assert.equal(calls[1].address.searchParams.get("lang"), "en");
  assert.equal(calls[1].address.searchParams.get("kind"), null);
  assert.equal(calls[1].address.searchParams.get("fmt"), "json3");
  assert.equal(calls.length, 2);
});

test("automatic captions are used when nobody wrote any in the spoken language", () => {
  assert.equal(pickTrack([track("de"), track("es", "asr")]).kind, "asr");
  assert.equal(pickTrack([track("de"), track("fr")]).languageCode, "de");
  // "en-US" written captions match "en" automatic ones.
  assert.equal(pickTrack([track("ar"), track("en-US"), track("en", "asr")]).languageCode, "en-US");
});

test("translated captions are not mistaken for the spoken language", () => {
  // No automatic captions: the list is alphabetical, so Arabic comes first.
  const translations = [track("ar"), track("de"), track("en"), track("es")];
  assert.equal(pickTrack(translations).languageCode, "en");
  // The track YouTube marks as the default wins over English.
  const list = { defaultAudioTrackIndex: 0, audioTracks: [{ defaultCaptionTrackIndex: 3 }] };
  assert.equal(pickTrack(translations, list).languageCode, "es");

  // A dubbed lecture, as YouTube really lists it: automatic captions in many
  // languages, Arabic first, and one track a person wrote in English.
  const dubbed = [track("ar", "asr"), track("bn", "asr"), track("en", "asr"), track("en"), track("fr", "asr")];
  const withDefault = { defaultAudioTrackIndex: 0, audioTracks: [{ defaultCaptionTrackIndex: 3 }] };
  assert.deepEqual(pickTrack(dubbed, withDefault), track("en"));
  assert.deepEqual(pickTrack(dubbed), track("en"));
  // The default is automatic: a written track in the same language is better.
  const automaticDefault = { audioTracks: [{ defaultCaptionTrackIndex: 2 }] };
  assert.deepEqual(pickTrack(dubbed, automaticDefault), track("en"));
  // Nothing written and no default: English automatic captions, not Arabic.
  assert.deepEqual(pickTrack(dubbed.filter((item) => item.kind)), track("en", "asr"));
});

test("a video that cannot be fetched gives a clear reason and saves nothing", async (t) => {
  const url = "https://youtu.be/" + ID;
  fakeYouTube(t, playable([]), EVENTS);
  await assert.rejects(youtubeSource({ url }), (err) => err.status === 400 && err.code === "no_captions");
  t.mock.restoreAll();
  fakeYouTube(t, { playabilityStatus: { status: "LOGIN_REQUIRED" } }, EVENTS);
  await assert.rejects(youtubeSource({ url }), (err) => err.status === 502 && /Paste the transcript/.test(err.message));
  t.mock.restoreAll();
  fakeYouTube(t, { playabilityStatus: { status: "ERROR" } }, EVENTS);
  await assert.rejects(youtubeSource({ url }), (err) => err.status === 400 && /no public video/.test(err.message));
  t.mock.restoreAll();
  fakeYouTube(t, playable([track("en")]), []);
  await assert.rejects(youtubeSource({ url }), (err) => err.status === 502 && /empty transcript/.test(err.message));
  t.mock.restoreAll();
  t.mock.method(global, "fetch", async () => {
    throw new Error("offline");
  });
  await assert.rejects(youtubeSource({ url }), (err) => err.status === 502 && /did not answer/.test(err.message));
});

test("a caption address that is not YouTube's is never followed", async (t) => {
  const elsewhere = { languageCode: "en", baseUrl: "https://example.org/api/timedtext?v=" + ID };
  const calls = fakeYouTube(t, playable([elsewhere]), EVENTS);
  await assert.rejects(youtubeSource({ url: "https://youtu.be/" + ID }), (err) => err.status === 502);
  assert.equal(calls.length, 1);
});

test("a very long fetched transcript is refused whole", async (t) => {
  const events = Array.from({ length: 2500 }, (_, i) => ({ tStartMs: i * 4000, segs: [{ utf8: "word ".repeat(20) }] }));
  fakeYouTube(t, playable([track("en")]), events);
  await assert.rejects(youtubeSource({ url: "https://youtu.be/" + ID }), /too long/);
});

// A stand-in for the Supabase client: remembers inserts and answers lookups.
function fakeSupabase(existingRow) {
  const saved = [];
  const query = (row) => {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: existingRow || null, error: null }), single: async () => ({ data: row, error: null }) };
    return chain;
  };
  return {
    saved,
    from: () => ({
      select: () => query(null),
      insert: (row) => {
        saved.push(row);
        return query({ id: "new-source", created_at: "2026-12-04T00:00:00Z", file_name: null, ...row });
      },
    }),
  };
}

async function postConnection(t, supabase, body) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    Object.assign(req, { job: { id: "project" }, user: { id: "alice" }, supabase });
    next();
  });
  app.use("/connections", require("../routes/connections"));
  app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.code, message: err.message }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const address = `http://127.0.0.1:${server.address().port}/connections`;
  const realFetch = global.fetch;
  t.mock.method(global, "fetch", async (url, options) =>
    String(url).startsWith("http://127.0.0.1") ? realFetch(url, options) : Response.json({ title: "Me at the zoo" }),
  );
  return fetch(address, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

test("the route saves an approved video once, in the caller's project", async (t) => {
  const youtube = { url: "https://youtu.be/" + ID, transcript: PANEL };
  const supabase = fakeSupabase();
  const unapproved = await postConnection(t, supabase, { youtube });
  assert.equal(unapproved.status, 400);
  assert.equal(supabase.saved.length, 0);

  const created = await postConnection(t, supabase, { approved: true, youtube });
  assert.equal(created.status, 201);
  const body = await created.json();
  assert.equal(body.kind, "youtube");
  assert.equal(body.url, "https://www.youtube.com/watch?v=" + ID);
  assert.equal(body.content, undefined);
  assert.deepEqual(
    { job: supabase.saved[0].job_id, user: supabase.saved[0].user_id, key: supabase.saved[0].connector_id },
    { job: "project", user: "alice", key: "youtube:" + ID },
  );

  const again = await postConnection(t, fakeSupabase({ id: "existing" }), { approved: true, youtube });
  assert.equal(again.status, 409);
  assert.equal((await again.json()).error, "already_connected");
});
