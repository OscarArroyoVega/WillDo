const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const { importConnector, pack, catalog } = require("../lib/connectors");
const { retrieve, grounded, NO_EVIDENCE } = require("../lib/answerEngine");
const { complete, DEFAULT_MODEL } = require("../lib/claude");

async function scratch(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "willdo-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}

test("folder evidence links resolve to the original file and exact JavaScript substring", async (t) => {
  const dir = await scratch(t);
  await fs.mkdir(path.join(dir, "briefs"));
  await fs.writeFile(path.join(dir, "briefs", "plan.md"), "🚲 First release ships in May.");
  await fs.writeFile(path.join(dir, ".private.txt"), "unpublished");
  await fs.symlink(path.join(dir, ".private.txt"), path.join(dir, "linked.txt"));
  const snapshot = await importConnector({ kind: "folder", path: dir });
  const [ref] = retrieve([{ id: "s", title: "Research", ...snapshot }], "When is the release?");
  assert.equal(ref.locator, "briefs/plan.md");
  assert.equal(ref.excerpt, "🚲 First release ships in May.");
  assert.equal(snapshot.content.slice(ref.start, ref.end), ref.excerpt);
});

test("SQLite imports only configured columns with a row key", async (t) => {
  const file = path.join(await scratch(t), "lab.sqlite");
  const db = new DatabaseSync(file);
  db.exec(
    "create table metrics (id integer primary key, reading integer, hidden text);insert into metrics values(7,42,'private');",
  );
  db.close();
  const result = await importConnector({
    kind: "sqlite",
    path: file,
    table: "metrics",
    key: "id",
    columns: ["reading"],
  });
  assert.equal(result.sections[0].locator, "metrics · id=7");
  assert.deepEqual(JSON.parse(result.content), { id: 7, reading: 42 });
});

test("snapshot rejects empty or oversized scopes in full", () => {
  assert.throws(() => pack([]), /No readable/);
  assert.throws(() => pack([{ locator: "a.txt", text: "é".repeat(120001) }]), /smaller scope/);
  assert.throws(() => pack(Array(101).fill({ locator: "a", text: "x" })), /smaller scope/);
});

test("connector catalog is private to approved users", async (t) => {
  const file = path.join(await scratch(t), "catalog.json");
  await fs.writeFile(file, JSON.stringify([{ id: "staff", users: ["alice"] }]));
  const old = process.env.WILLDO_CONNECTORS_FILE;
  process.env.WILLDO_CONNECTORS_FILE = file;
  t.after(() => {
    if (old === undefined) delete process.env.WILLDO_CONNECTORS_FILE;
    else process.env.WILLDO_CONNECTORS_FILE = old;
  });
  assert.equal((await catalog("alice")).length, 1);
  assert.deepEqual(await catalog("bob"), []);
});

test("HTTP approval gate rejects before it reads any connector", async (t) => {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.job = { id: "project" };
    req.user = { id: "alice" };
    next();
  });
  app.use("/connections", require("../routes/connections"));
  app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.code }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/connections`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ connector_id: "private" }),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "validation_error");
});

test("owner routes each task and verifies references against retrieved evidence", async (t) => {
  const settings = ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", "ANTHROPIC_OUTPUT_MODEL", "ANTHROPIC_CHAT_MODEL"];
  const before = Object.fromEntries(settings.map((name) => [name, process.env[name]]));
  t.after(() => {
    for (const name of settings)
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
  });
  delete process.env.ANTHROPIC_MODEL;
  delete process.env.ANTHROPIC_CHAT_MODEL;
  process.env.ANTHROPIC_OUTPUT_MODEL = "owner-output-model";
  process.env.ANTHROPIC_API_KEY = "test-value";
  let reply = "Launch in May [1].";
  let stopReason = "end_turn";
  let request;
  // Stands in for Anthropic's Messages API, so the test never uses the network.
  t.mock.method(global, "fetch", async (url, options) => {
    assert.equal(String(url), "https://api.anthropic.com/v1/messages");
    request = JSON.parse(options.body);
    return Response.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: request.model,
      content: [{ type: "text", text: reply }],
      stop_reason: stopReason,
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  });
  const refs = retrieve([{ id: "a", title: "Brief", content: "Launch in May." }], "launch");
  const result = await grounded("OUTPUT", { model: "client/ignored" }, refs);
  assert.equal(request.model, "owner-output-model");
  assert.equal(typeof request.system, "string");
  assert.deepEqual(result.citations, refs);
  reply = "Wrong marker [99]";
  await assert.rejects(grounded("CHAT", {}, refs), (err) => err.code === "invalid_citations");
  assert.equal(request.model, DEFAULT_MODEL);
  process.env.ANTHROPIC_MODEL = "owner-general-model";
  reply = NO_EVIDENCE;
  assert.deepEqual((await grounded("CHAT", {}, refs)).citations, []);
  assert.equal(request.model, "owner-general-model");
  reply = "Cut short [1]";
  stopReason = "max_tokens";
  await assert.rejects(grounded("CHAT", {}, refs), (err) => err.code === "model_unavailable");
  delete process.env.ANTHROPIC_API_KEY;
  await assert.rejects(complete("CHAT", "", {}), (err) => err.status === 503);
});

test("no chunk cuts a character in half", () => {
  const { METHODS, chunks, normalize } = require("../lib/chunking");
  const { spread } = require("../lib/answerEngine");
  // An emoji is stored as two string units. Half of one cannot be saved in
  // the database or sent to the model, so a cut must never fall between them.
  const whole = (text) =>
    !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text);
  assert.ok(whole("a😀b") && !whole("a😀b".slice(0, 2)) && !whole("a😀b".slice(2)));
  // A run of emoji with no spaces, shifted by one so that even cuts split one,
  // and prose with an emoji exactly where the first 1,000-unit cut falls.
  const faces = "x" + "😀".repeat(2600);
  const prose = "a".repeat(999) + "😀" + " plain words follow here.".repeat(80) + " " + "b".repeat(299) + "😀😀" + "c".repeat(900);
  for (const content of [faces, prose]) {
    const section = { start: 0, end: content.length, locator: "Notes" };
    for (const { id } of METHODS) {
      for (const size of [300, 1000]) {
        for (const overlap of [0, 20, 50]) {
          const label = `${id}/${size}/${overlap}`;
          const covered = new Array(content.length).fill(false);
          for (const [a, b] of chunks(content, section, normalize({ method: id, size, overlap }))) {
            assert.ok(whole(content.slice(a, b)), `${label}: whole characters`);
            assert.ok(b > a && b - a <= size, `${label}: fits`);
            for (let i = a; i < b; i += 1) covered[i] = true;
          }
          const missed = [...content.matchAll(/\S/gu)].filter((match) => !covered[match.index]).length;
          assert.equal(missed, 0, `${label}: covers the text`);
        }
      }
    }
    // The passages of an output built from the sources survive being saved.
    const refs = spread([{ id: "s", title: "Notes", content }]);
    assert.ok(refs.length > 1);
    for (const ref of refs) {
      assert.ok(whole(ref.excerpt), "passage: whole characters");
      assert.equal(content.slice(ref.start, ref.end), ref.excerpt);
    }
  }
});

test("every chunking method cuts exact pieces that fit and cover the text", () => {
  const { METHODS, SIZES, chunks, normalize } = require("../lib/chunking");
  // Three topics, each a heading and several paragraphs of full sentences.
  const topic = (name, word) =>
    `## ${name}\n\n` +
    Array.from({ length: 6 }, (_, i) =>
      `The ${word} report number ${i} covers ${word} spending in detail. ` +
      `Each ${word} figure was checked twice by the ${word} team. ` +
      `Nobody disputed the ${word} totals this year.`,
    ).join("\n\n");
  const content = [topic("Harbour", "harbour"), topic("Library", "library"), topic("Roads", "roads")].join("\n\n");
  const section = { start: 0, end: content.length, locator: "Report" };
  for (const { id } of METHODS) {
    for (const size of [300, 1000]) {
      const plan = normalize({ method: id, size, overlap: 20 });
      const spans = chunks(content, section, plan);
      assert.ok(spans.length > 1, `${id}/${size}: more than one chunk`);
      const covered = new Array(content.length).fill(false);
      for (const [a, b] of spans) {
        assert.ok(b > a && b - a <= size, `${id}/${size}: fits`);
        assert.equal(content.slice(a, b), content.slice(a, b).trim(), `${id}/${size}: no stray white space`);
        for (let i = a; i < b; i += 1) covered[i] = true;
      }
      // Nothing but white space is left out.
      const missed = [...content].filter((char, i) => !covered[i] && /\S/.test(char)).length;
      assert.equal(missed, 0, `${id}/${size}: covers the text`);
    }
  }
  const of = (method, size = 1000) => chunks(content, section, normalize({ method, size })).map(([a, b]) => content.slice(a, b));
  // Sentences and paragraphs are never cut in the middle.
  for (const chunk of [...of("sentence", 300), ...of("paragraph", 500), ...of("recursive", 500)]) {
    assert.match(chunk, /^(## |The |Each |Nobody )/);
    assert.match(chunk, /(\.|Harbour|Library|Roads)$/);
  }
  // Structure: every chunk starts at a heading while a whole topic fits.
  assert.deepEqual(of("structure", 4000).map((chunk) => chunk.slice(0, 6)), ["## Har", "## Lib", "## Roa"]);
  // Topic: three subjects with their own wording come out as three chunks,
  // with no headings or blank lines to help.
  const subjects = [
    "The harbour wall needs repair after the winter storms. Boats moored along the harbour quay pay a yearly mooring fee. The harbour master counts the boats on every tide. Storm damage to the quay wall costs the harbour most. Mooring fees for boats rose after the storms.",
    "The library lends books to every resident for free. Readers return most books within three weeks. The library bought new shelves for the children books. Late books cost readers a small fine. Librarians say the shelves are full of returned books.",
    "Potholes on the ring road are filled each spring. Traffic on the ring road doubles during the school run. The council resurfaced the road with new tarmac. Drivers report potholes through the council website. Fresh tarmac keeps the traffic moving and the potholes away.",
  ];
  const prose = subjects.join(" ");
  const byTopic = chunks(prose, { start: 0, end: prose.length }, normalize({ method: "topic", size: 4000 }));
  assert.deepEqual(byTopic.map(([x, y]) => prose.slice(x, y)), subjects);
  // Each method names its own settings, and every name is a real setting.
  for (const { id, params } of METHODS) {
    assert.ok(params.includes("size"), `${id}: has a size`);
    for (const name of params) assert.ok(name in normalize(), `${id}: ${name} is a setting`);
  }
  assert.deepEqual(
    METHODS.filter(({ params }) => params.includes("overlap")).map(({ id }) => id),
    ["fixed", "sentence"],
  );
  // Topic sensitivity: a higher one never gives fewer chunks.
  const topicCount = (sensitivity) =>
    chunks(content, section, normalize({ method: "topic", size: 4000, sensitivity })).length;
  assert.ok(topicCount("low") <= topicCount("medium") && topicCount("medium") <= topicCount("high"));
  assert.equal(normalize({ sensitivity: "extreme" }).sensitivity, "medium");
  // Overlap repeats the end of a chunk at the start of the next; none does not.
  const fixed = (overlap) => chunks(content, section, normalize({ method: "fixed", size: 500, overlap }));
  assert.ok(fixed(20)[1][0] < fixed(20)[0][1]);
  assert.ok(fixed(0)[1][0] >= fixed(0)[0][1]);
  // Unknown values fall back to the defaults.
  assert.deepEqual(normalize({ method: "made-up", size: 7, passages: 999 }), normalize());
  assert.ok(SIZES.includes(normalize().size));
  // The number of passages sent to the model follows the setting.
  const sources = [{ id: "s", title: "Report", content }];
  assert.equal(retrieve(sources, "harbour spending", { method: "sentence", size: 300, passages: 4 }).length, 4);
  for (const ref of retrieve(sources, "library totals", { method: "topic" }))
    assert.equal(content.slice(ref.start, ref.end), ref.excerpt);
});

test("an output built from the sources reads passages spread across every source", () => {
  const { spread, SPREAD_PASSAGES, SPREAD_CHARACTERS } = require("../lib/answerEngine");
  // Numbered sentences, so every passage is different text.
  const text = (name, sentences) =>
    Array.from({ length: sentences }, (_, i) => `${name} fact ${i} is on record.`).join(" ");
  const source = (id, sentences) => ({ id, title: id, content: text(id, sentences) });
  const exact =(sources, refs) => {
    const byId = new Map(sources.map((item) => [item.id, item]));
    refs.forEach((ref, i) => {
      assert.equal(byId.get(ref.source_id).content.slice(ref.start, ref.end), ref.excerpt);
      assert.equal(ref.number, i + 1);
    });
  };
  const inReadingOrder = (sources, refs) => {
    const order = sources.map((item) => item.id);
    for (let i = 1; i < refs.length; i += 1) {
      const a = refs[i - 1];
      const b = refs[i];
      assert.ok(
        order.indexOf(a.source_id) < order.indexOf(b.source_id) ||
          (a.source_id === b.source_id && a.start < b.start),
      );
    }
  };

  const characters = (refs) => refs.reduce((sum, ref) => sum + ref.excerpt.length, 0);
  const letters = (value) => value.replace(/\s/g, "");

  // Within the limit: every passage of every source, so all the text is read.
  const small = [source("alpha", 40), source("beta", 25)];
  const all = spread(small);
  for (const item of small)
    // Compared with === so a failure does not print both long texts.
    assert.ok(
      letters(all.filter((ref) => ref.source_id === item.id).map((ref) => ref.excerpt).join("")) ===
        letters(item.content),
      `${item.id}: read whole`,
    );
  exact(small, all);
  inReadingOrder(small, all);

  // The chat's chunking settings do not change what is read. One plain source
  // of about 36,000 characters is at most 60 passages, so it is read whole,
  // whatever is passed as settings: cut by the smallest chat chunk size, 60
  // passages would hold half of it. (The limit is the 60 passages. Several
  // sources can pass it with less than 60,000 characters, because the last
  // passage of each can be short.)
  const medium = [source("medium", 1300)];
  assert.ok(medium[0].content.length > 30000 && medium[0].content.length <= SPREAD_CHARACTERS);
  const whole = spread(medium);
  assert.ok(
    letters(whole.map((ref) => ref.excerpt).join("")) === letters(medium[0].content),
    "medium: read whole",
  );
  assert.ok(whole.length <= SPREAD_PASSAGES);
  assert.deepEqual(spread(medium, { method: "sentence", size: 300, overlap: 50 }), whole);
  assert.deepEqual(spread(medium, { method: "fixed", size: 4000, overlap: 0 }), whole);

  // Over the limit: one short source and two long ones.
  const mixed = [source("short", 5), source("long", 4000), source("longer", 6000)];
  const picked = spread(mixed);
  assert.equal(picked.length, SPREAD_PASSAGES);
  assert.ok(characters(picked) <= SPREAD_CHARACTERS);
  exact(mixed, picked);
  inReadingOrder(mixed, picked);
  for (const item of mixed) {
    const mine = picked.filter((ref) => ref.source_id === item.id);
    assert.ok(mine.length >= 1, `${item.id}: not left out`);
    assert.equal(mine[0].start, 0, `${item.id}: starts at the beginning`);
    if (item.id === "short") continue;
    // The last passage ends where the text ends, and one sits near the middle.
    assert.equal(mine.at(-1).end, item.content.length, `${item.id}: reaches the end`);
    const middle = item.content.length / 2;
    assert.ok(mine.some((ref) => Math.abs(ref.start - middle) < item.content.length / 10), `${item.id}: has a middle`);
  }
  // The longer source gets more places than the long one.
  const places = (id) => picked.filter((ref) => ref.source_id === id).length;
  assert.ok(places("longer") > places("long") && places("long") > places("short"));

  // Several short sources beside one long one: giving each short source its
  // one place must not push the total past the limit.
  const crowd = [source("a", 2), source("b", 2), source("c", 2), source("huge", 6000)];
  const shared = spread(crowd);
  assert.equal(shared.length, SPREAD_PASSAGES);
  for (const item of crowd)
    assert.ok(shared.some((ref) => ref.source_id === item.id), `${item.id}: not left out`);
  exact(crowd, shared);
  inReadingOrder(crowd, shared);

  // Places go by length, not by number of passages. A table of 300 short rows
  // has three times the passages of a long document but a fifth of its text,
  // so the document gets most of the places.
  const rows = Array.from({ length: 300 }, (_, i) => `Row ${i}: stock item ${i} is counted and on the shelf.`);
  const table = { id: "table", title: "Stock", content: rows.join("\n\n"), sections: [] };
  rows.reduce((start, row, i) => {
    table.sections.push({ start, end: start + row.length, locator: `row ${i + 1}` });
    return start + row.length + 2;
  }, 0);
  const report = source("report", 3600);
  assert.ok(report.content.length > 4 * table.content.length);
  const both = spread([table, report]);
  assert.equal(both.length, SPREAD_PASSAGES);
  const from = (id) => both.filter((ref) => ref.source_id === id).length;
  assert.ok(from("report") > 3 * from("table"), `report ${from("report")}, table ${from("table")}`);
  assert.ok(from("table") >= 1);
  exact([table, report], both);
  inReadingOrder([table, report], both);

  // The same sources give the same passages every time.
  assert.deepEqual(spread(mixed), picked);
  // A source with sections keeps its locators, and no sources gives nothing.
  const filed = { id: "f", title: "Folder", content: "First file.\nSecond file.", sections: [
    { start: 0, end: 11, locator: "a.md" },
    { start: 12, end: 24, locator: "b.md" },
  ] };
  assert.deepEqual(spread([filed]).map((ref) => [ref.locator, ref.excerpt]), [
    ["a.md", "First file."],
    ["b.md", "Second file."],
  ]);
  assert.deepEqual(spread([]), []);
});

test("an output built from the sources keeps only the passages the model cited", async (t) => {
  const { spread } = require("../lib/answerEngine");
  const before = process.env.ANTHROPIC_API_KEY;
  t.after(() => {
    if (before === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = before;
  });
  process.env.ANTHROPIC_API_KEY = "test-value";
  let reply;
  let request;
  // Stands in for Anthropic's Messages API, so the test never uses the network.
  t.mock.method(global, "fetch", async (url, options) => {
    request = JSON.parse(options.body);
    return Response.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: request.model,
      content: [{ type: "text", text: reply }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  });
  const sources = [
    { id: "a", title: "Brief", content: "Launch in May." },
    { id: "b", title: "Budget", content: "The budget is 40,000 pounds." },
  ];
  const refs = spread(sources);
  assert.equal(refs.length, 2);
  reply = "## Plan\n\nThe budget is 40,000 pounds [2].";
  const result = await grounded("OUTPUT", { format: "Write a summary." }, refs);
  // The model was given the format and the passages, and no conversation.
  const sent = JSON.parse(request.messages[0].content);
  assert.deepEqual(Object.keys(sent).sort(), ["evidence", "format"]);
  assert.equal(sent.evidence.length, 2);
  assert.deepEqual(result.citations, [refs[1]]);
  assert.equal(sources[1].content.slice(result.citations[0].start, result.citations[0].end), result.citations[0].excerpt);
  // A reference number that was not among the passages fails the request.
  reply = "The launch slipped to June [3].";
  await assert.rejects(grounded("OUTPUT", { format: "Write a summary." }, refs), (err) => err.code === "invalid_citations");
});

test("the chat model is the project's pick only when the server offers it", async (t) => {
  const { chatMenu, chatModel } = require("../lib/claude");
  const settings = ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", "ANTHROPIC_CHAT_MODEL", "OPENROUTER_API_KEY"];
  const before = Object.fromEntries(settings.map((name) => [name, process.env[name]]));
  t.after(() => {
    for (const name of settings)
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
  });
  delete process.env.ANTHROPIC_MODEL;
  delete process.env.ANTHROPIC_CHAT_MODEL;
  delete process.env.OPENROUTER_API_KEY;
  process.env.ANTHROPIC_API_KEY = "test-value";

  const requests = [];
  // Stands in for Anthropic and OpenRouter, so the test never uses the network.
  t.mock.method(global, "fetch", async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;
    requests.push({ url: String(url), body, auth: options.headers?.Authorization });
    if (String(url) === "https://openrouter.ai/api/v1/models")
      return Response.json({
        data: [
          { id: "acme/talker-2", name: "Acme: Talker 2", architecture: { output_modalities: ["text"] }, top_provider: { max_completion_tokens: 4096 } },
          { id: "acme/painter", name: "Acme: Painter", architecture: { output_modalities: ["image"] } },
        ],
      });
    if (String(url) === "https://openrouter.ai/api/v1/chat/completions")
      return Response.json({ choices: [{ message: { content: "Launch in May [1]." }, finish_reason: "stop" }] });
    return Response.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: body.model,
      content: [{ type: "text", text: "Launch in May [1]." }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  });

  // Without an OpenRouter key: Anthropic models only, and no request for the list.
  const direct = await chatMenu();
  assert.ok(direct.every((model) => model.group === "Anthropic"));
  assert.ok(direct.some((model) => model.id === DEFAULT_MODEL));
  assert.equal(requests.length, 0);
  assert.equal(chatModel("claude-haiku-5-5"), "claude-haiku-5-5");
  assert.equal(chatModel("someone-elses-model"), DEFAULT_MODEL);
  assert.equal(chatModel("openrouter:acme/talker-2"), DEFAULT_MODEL);
  assert.equal(chatModel(null), DEFAULT_MODEL);

  // With a key: text models from OpenRouter are added. The list request has no key in it.
  process.env.OPENROUTER_API_KEY = "router-test-value";
  const menu = await chatMenu();
  assert.equal(requests.at(-1).auth, undefined);
  const added = menu.filter((model) => model.group !== "Anthropic");
  assert.deepEqual(added, [{ id: "openrouter:acme/talker-2", label: "Talker 2", group: "OpenRouter · Acme" }]);
  assert.equal(chatModel("openrouter:acme/talker-2"), "openrouter:acme/talker-2");

  const refs = retrieve([{ id: "a", title: "Brief", content: "Launch in May." }], "launch");
  // An Anthropic pick goes to Anthropic.
  await grounded("CHAT", {}, refs, chatModel("claude-sonnet-5-5"));
  assert.equal(requests.at(-1).url, "https://api.anthropic.com/v1/messages");
  assert.equal(requests.at(-1).body.model, "claude-sonnet-5-5");
  // An OpenRouter pick goes to OpenRouter, with its own key and the model's limit.
  const result = await grounded("CHAT", {}, refs, chatModel("openrouter:acme/talker-2"));
  assert.equal(requests.at(-1).url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(requests.at(-1).body.model, "acme/talker-2");
  assert.equal(requests.at(-1).body.max_tokens, 4096);
  assert.equal(requests.at(-1).auth, "Bearer router-test-value");
  assert.deepEqual(result.citations, refs);

  // An owner model that is not on the list is offered first and is the default.
  process.env.ANTHROPIC_CHAT_MODEL = "owner-chat-model";
  assert.equal((await chatMenu())[0].id, "owner-chat-model");
  assert.equal(chatModel(undefined), "owner-chat-model");
});
