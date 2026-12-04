const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const { importConnector, pack, catalog } = require("../lib/connectors");
const { retrieve, grounded, NO_EVIDENCE } = require("../lib/answerEngine");
const { complete } = require("../lib/openrouter");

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
  process.env.OPENROUTER_MODEL = "owner/general";
  process.env.OPENROUTER_OUTPUT_MODEL = "owner/output";
  process.env.OPENROUTER_API_KEY = "test-value";
  let reply = "Launch in May [1].";
  let request;
  t.mock.method(global, "fetch", async (url, options) => {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    request = JSON.parse(options.body);
    return Response.json({ choices: [{ message: { content: reply } }] });
  });
  const refs = retrieve([{ id: "a", title: "Brief", content: "Launch in May." }], "launch");
  const result = await grounded("OUTPUT", { model: "client/ignored" }, refs);
  assert.equal(request.model, "owner/output");
  assert.deepEqual(result.citations, refs);
  reply = "Wrong marker [99]";
  await assert.rejects(grounded("CHAT", {}, refs), (err) => err.code === "invalid_citations");
  reply = NO_EVIDENCE;
  assert.deepEqual((await grounded("CHAT", {}, refs)).citations, []);
  delete process.env.OPENROUTER_API_KEY;
  await assert.rejects(complete("CHAT", "", {}), (err) => err.status === 503);
});
