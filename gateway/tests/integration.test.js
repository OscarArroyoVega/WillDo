// API integration tests for the Jobbook core loop.
// Run from gateway/ with the backend already running on port 3101:
//
//   node tests/integration.test.js
//
// Signs in as the seeded demo user, walks the whole core loop (create job,
// add sources, pick a style, ask, list, export), then checks the error cases
// and that a second user cannot see the demo user's data.
//
// The second user comes from QA_EMAIL / QA_PASSWORD when both are set.
// Otherwise the test creates one with the secret key and deletes it at the end.
// Every job this test creates is deleted at the end.

require("../env").loadEnv(["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]);

const { createClient } = require("@supabase/supabase-js");
const { createQaUser, deleteQaUser, QA_TITLE_PREFIX } = require("./qa-user");
const { getAdminClient } = require("../supabase");

const API = process.env.API_URL || "http://localhost:3101/api";
const DEMO_EMAIL = "demo@jobbook-demo.com";
const DEMO_PASSWORD = "Jobbook-Demo-2026";
const SEEDED_TITLES = ["Riverside Council cleaning tender", "Checkout research, June"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";
const UNAUTHORIZED = { error: "unauthorized", message: "Invalid or expired token." };

// --- Tiny test runner -------------------------------------------------------

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    failures.push(`${name}: ${err.message}`);
    console.log(`  FAIL  ${name}\n        ${err.message}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function equal(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  assert(a === e, `${label}: expected ${e}, got ${a}`);
}

function sameKeys(object, keys, label) {
  equal(Object.keys(object).sort(), [...keys].sort(), `${label} fields`);
}

// --- HTTP helper ------------------------------------------------------------

async function call(method, path, { token, body, rawBody, headers = {} } = {}) {
  const requestHeaders = { ...headers };
  if (token) requestHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== undefined) requestHeaders["Content-Type"] = "application/json";

  const response = await fetch(API + path, {
    method,
    headers: requestHeaders,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

function expectError(response, status, code, message) {
  equal(response.status, status, "status");
  assert(response.json, "the error body is not JSON");
  sameKeys(response.json, ["error", "message"], "error body");
  equal(response.json.error, code, "error code");
  if (message !== undefined) equal(response.json.message, message, "error message");
  assert(typeof response.json.message === "string" && response.json.message, "message is empty");
}

async function signIn(email, password) {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Could not sign in as ${email}: ${error.message}`);
  return data.session.access_token;
}

// --- Shape checks from docs/archive/api-contract.md ----------------------------------

const JOB_FIELDS = ["id", "title", "output_style", "source_count", "created_at", "updated_at"];
// `url` points back to the original; it is set for YouTube videos and null otherwise.
const SOURCE_LIST_FIELDS = ["id", "job_id", "title", "kind", "file_name", "url", "char_count", "preview", "created_at"];
const SOURCE_FULL_FIELDS = [...SOURCE_LIST_FIELDS, "content"];
const MESSAGE_FIELDS = ["id", "job_id", "role", "content", "output_style", "engine", "citations", "created_at"];
const STYLES = ["summary", "bullet_points", "briefing_doc", "faq"];

function checkJob(job) {
  sameKeys(job, JOB_FIELDS, "job");
  assert(UUID.test(job.id), "job.id is not a UUID");
  assert(typeof job.title === "string" && job.title.length > 0, "job.title is empty");
  assert(STYLES.includes(job.output_style), `job.output_style is ${job.output_style}`);
  assert(Number.isInteger(job.source_count), "job.source_count is not a whole number");
  assert(ISO_TIME.test(job.created_at), `job.created_at is ${job.created_at}`);
  assert(ISO_TIME.test(job.updated_at), `job.updated_at is ${job.updated_at}`);
}

function checkSource(source, { full }) {
  sameKeys(source, full ? SOURCE_FULL_FIELDS : SOURCE_LIST_FIELDS, "source");
  assert(UUID.test(source.id), "source.id is not a UUID");
  assert(UUID.test(source.job_id), "source.job_id is not a UUID");
  assert(["text", "file"].includes(source.kind), `source.kind is ${source.kind}`);
  assert(source.file_name === null || typeof source.file_name === "string", "source.file_name type");
  assert(source.url === null || typeof source.url === "string", "source.url type");
  assert(Number.isInteger(source.char_count), "source.char_count is not a whole number");
  assert(typeof source.preview === "string" && source.preview.length <= 200, "source.preview too long");
  assert(ISO_TIME.test(source.created_at), `source.created_at is ${source.created_at}`);
  if (full) {
    equal(source.char_count, source.content.length, "char_count");
    equal(source.preview, source.content.slice(0, 200), "preview");
  }
}

function checkMessage(message, role) {
  sameKeys(message, MESSAGE_FIELDS, "message");
  assert(UUID.test(message.id), "message.id is not a UUID");
  equal(message.role, role, "role");
  assert(typeof message.content === "string" && message.content.length > 0, "message.content empty");
  assert(Array.isArray(message.citations), "citations is not an array");
  assert(ISO_TIME.test(message.created_at), `message.created_at is ${message.created_at}`);
  if (role === "user") {
    equal(message.output_style, null, "user output_style");
    equal(message.engine, null, "user engine");
    equal(message.citations, [], "user citations");
  } else {
    equal(message.output_style, null, "chat format");
    equal(message.engine, "anthropic", "assistant engine");
    for (const citation of message.citations) {
      sameKeys(citation, ["source_id", "title","number","start","end","locator","excerpt"], "citation");
    }
  }
}

// --- Test data ----------------------------------------------------------------

const TENDER_NOTICE = `Harbourside Borough Council invites bids to run the catering service at three leisure centres from 1 March 2027. The contract runs for four years, with a break clause after the second year.

Bidders must hold a five-star food hygiene rating at every site they currently operate. Bidders must also show two public-sector catering references from the last three years.

Bids are due through the council portal by 12 noon on 15 January 2027. The council will score bids 70 per cent on quality and 30 per cent on price.`;

const SITE_VISIT_NOTES = `# Site visit, 24 November

The main kitchen at Dockside Leisure Centre is small and its extraction hood needs replacing before opening day.

Staff parking at Dockside is limited to six spaces, so early deliveries will have to use the rear service yard.

The cafe counter at Quayside seats forty people and already has a working coffee machine that the council will leave in place.`;

const QUESTION_HYGIENE = "What food hygiene rating must bidders hold?";
const QUESTION_BOTH = "What should we know about the kitchen and the contract?";
const QUESTION_UNRELATED = "Who won the 1998 football World Cup?";

// --- The tests ------------------------------------------------------------------

async function run() {
  console.log(`Jobbook API integration tests against ${API}\n`);

  let demoToken = null;
  let qaToken = null;
  let createdQaUser = null;
  const createdJobIds = [];

  try {
    demoToken = await signIn(DEMO_EMAIL, DEMO_PASSWORD);

    if (process.env.QA_EMAIL && process.env.QA_PASSWORD) {
      qaToken = await signIn(process.env.QA_EMAIL, process.env.QA_PASSWORD);
    } else {
      createdQaUser = await createQaUser(getAdminClient());
      qaToken = await signIn(createdQaUser.email, createdQaUser.password);
    }

    // Clear anything an earlier, interrupted run left behind.
    const before = await call("GET", "/jobs", { token: demoToken });
    for (const job of before.json || []) {
      if (job.title.startsWith(QA_TITLE_PREFIX)) {
        await call("DELETE", `/jobs/${job.id}`, { token: demoToken });
      }
    }

    console.log("Health and auth");

    await test("GET /health is public and reports Anthropic", async () => {
      const response = await call("GET", "/health");
      equal(response.status, 200, "status");
      equal(response.json, { status: "ok", engine: "anthropic" }, "body");
    });

    await test("GET /jobs with no token returns 401 unauthorized", async () => {
      const response = await call("GET", "/jobs");
      equal(response.status, 401, "status");
      equal(response.json, UNAUTHORIZED, "body");
    });

    await test("GET /jobs with a garbage token returns 401 unauthorized", async () => {
      const response = await call("GET", "/jobs", { token: "this-is-not-a-token" });
      equal(response.status, 401, "status");
      equal(response.json, UNAUTHORIZED, "body");
    });

    await test("GET /jobs with a tampered real token returns 401 unauthorized", async () => {
      const [head, payload, signature] = demoToken.split(".");
      const flipped = signature[10] === "A" ? "B" : "A";
      const tampered = `${head}.${payload}.${signature.slice(0, 10)}${flipped}${signature.slice(11)}`;
      const response = await call("GET", "/jobs", { token: tampered });
      equal(response.status, 401, "status");
      equal(response.json, UNAUTHORIZED, "body");
    });

    await test("GET /jobs with a non-Bearer Authorization header returns 401", async () => {
      const response = await call("GET", "/jobs", { headers: { Authorization: `Basic ${demoToken}` } });
      equal(response.status, 401, "status");
      equal(response.json, UNAUTHORIZED, "body");
    });

    await test("POST /jobs and nested routes with no token return 401", async () => {
      const calls = [
        await call("POST", "/jobs", { body: { title: `${QA_TITLE_PREFIX} should not exist` } }),
        await call("GET", `/jobs/${UNKNOWN_ID}`),
        await call("GET", `/jobs/${UNKNOWN_ID}/sources`),
        await call("POST", `/jobs/${UNKNOWN_ID}/messages`, { body: { content: "Hello?" } }),
        await call("GET", `/jobs/${UNKNOWN_ID}/export`),
      ];
      for (const response of calls) {
        equal(response.status, 401, "status");
        equal(response.json, UNAUTHORIZED, "body");
      }
    });

    console.log("\nJobs");

    let seededJobs = [];
    await test("GET /jobs lists the demo user's seeded jobs, newest first", async () => {
      const response = await call("GET", "/jobs", { token: demoToken });
      equal(response.status, 200, "status");
      assert(Array.isArray(response.json), "body is not an array");
      response.json.forEach(checkJob);
      seededJobs = response.json.filter((job) => SEEDED_TITLES.includes(job.title));
      equal(seededJobs.length, 2, "seeded job count");
      seededJobs.forEach((job) => equal(job.source_count, 3, `${job.title} source_count`));
      const times = response.json.map((job) => Date.parse(job.updated_at));
      assert(times.every((time, i) => i === 0 || times[i - 1] >= time), "not ordered by updated_at, newest first");
    });

    await test("POST /jobs without a title returns 400 validation_error", async () => {
      expectError(await call("POST", "/jobs", { token: demoToken, body: {} }), 400, "validation_error");
      expectError(await call("POST", "/jobs", { token: demoToken, body: { title: "   " } }), 400, "validation_error");
      expectError(await call("POST", "/jobs", { token: demoToken, body: { title: "x".repeat(201) } }), 400, "validation_error");
      expectError(await call("POST", "/jobs", { token: demoToken, rawBody: "{not json" }), 400, "validation_error");
    });

    let job = null;
    const jobTitle = `${QA_TITLE_PREFIX} Harbourside catering tender`;
    await test("POST /jobs creates a job in the summary style with no sources", async () => {
      const response = await call("POST", "/jobs", { token: demoToken, body: { title: `  ${jobTitle}  ` } });
      equal(response.status, 201, "status");
      checkJob(response.json);
      createdJobIds.push(response.json.id);
      equal(response.json.title, jobTitle, "title (trimmed)");
      equal(response.json.output_style, "summary", "output_style");
      equal(response.json.source_count, 0, "source_count");
      job = response.json;
    });
    if (!job) throw new Error("Could not create the test job. The rest of the run needs it.");
    const jobPath = `/jobs/${job.id}`;

    await test("GET /jobs/:jobId returns the job", async () => {
      const response = await call("GET", jobPath, { token: demoToken });
      equal(response.status, 200, "status");
      equal(response.json, job, "job");
    });

    await test("GET /jobs/:jobId returns 404 not_found for an unknown id and a non-UUID id", async () => {
      expectError(await call("GET", `/jobs/${UNKNOWN_ID}`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", "/jobs/not-a-uuid", { token: demoToken }), 404, "not_found");
      expectError(await call("PUT", `/jobs/${UNKNOWN_ID}`, { token: demoToken, body: { title: "Renamed" } }), 404, "not_found");
      expectError(await call("DELETE", `/jobs/${UNKNOWN_ID}`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `/jobs/${UNKNOWN_ID}/sources`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `/jobs/${UNKNOWN_ID}/messages`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `/jobs/${UNKNOWN_ID}/export`, { token: demoToken }), 404, "not_found");
    });

    console.log("\nEmpty job");

    await test("GET sources and messages return [] for a new job", async () => {
      const sources = await call("GET", `${jobPath}/sources`, { token: demoToken });
      equal(sources.status, 200, "sources status");
      equal(sources.json, [], "sources");
      const messages = await call("GET", `${jobPath}/messages`, { token: demoToken });
      equal(messages.status, 200, "messages status");
      equal(messages.json, [], "messages");
    });

    await test("POST messages on a job with no sources returns 400 no_sources and saves nothing", async () => {
      const response = await call("POST", `${jobPath}/messages`, { token: demoToken, body: { content: QUESTION_HYGIENE } });
      expectError(response, 400, "no_sources", "Add a source before you start chatting.");
      const messages = await call("GET", `${jobPath}/messages`, { token: demoToken });
      equal(messages.json, [], "messages after the rejected question");
    });

    await test("GET export on a job with no answers returns 404 no_output", async () => {
      const response = await call("GET", `${jobPath}/export`, { token: demoToken });
      expectError(response, 404, "no_output", "This job has no results to export yet.");
    });

    console.log("\nSources");

    await test("POST sources rejects missing or oversized fields with 400 validation_error", async () => {
      const post = (body) => call("POST", `${jobPath}/sources`, { token: demoToken, body });
      expectError(await post({ content: "Some text." }), 400, "validation_error");
      expectError(await post({ title: "Tender notice" }), 400, "validation_error");
      expectError(await post({ title: "  ", content: "Some text." }), 400, "validation_error");
      expectError(await post({ title: "Tender notice", content: "   " }), 400, "validation_error");
      expectError(await post({ title: "Tender notice", content: "x".repeat(50001) }), 400, "validation_error");
      expectError(await post({ title: "Tender notice", content: "Some text.", kind: "pdf" }), 400, "validation_error");
      const sources = await call("GET", `${jobPath}/sources`, { token: demoToken });
      equal(sources.json, [], "sources after the rejected requests");
    });

    const sources = [];
    await test("POST sources adds a pasted source (kind defaults to text)", async () => {
      const response = await call("POST", `${jobPath}/sources`, {
        token: demoToken,
        body: { title: " Tender notice ", content: TENDER_NOTICE },
      });
      equal(response.status, 201, "status");
      checkSource(response.json, { full: true });
      equal(response.json.job_id, job.id, "job_id");
      equal(response.json.title, "Tender notice", "title (trimmed)");
      equal(response.json.kind, "text", "kind");
      equal(response.json.file_name, null, "file_name");
      equal(response.json.content, TENDER_NOTICE, "content saved exactly as sent");
      sources.push(response.json);
    });

    await test("POST sources adds a file source with its file name", async () => {
      const response = await call("POST", `${jobPath}/sources`, {
        token: demoToken,
        body: { title: "site-visit-notes.md", content: SITE_VISIT_NOTES, kind: "file", file_name: "site-visit-notes.md" },
      });
      equal(response.status, 201, "status");
      checkSource(response.json, { full: true });
      equal(response.json.kind, "file", "kind");
      equal(response.json.file_name, "site-visit-notes.md", "file_name");
      sources.push(response.json);
    });
    if (sources.length !== 2) throw new Error("Could not add the two test sources. The rest of the run needs them.");

    await test("GET sources lists both sources oldest first, without content", async () => {
      const response = await call("GET", `${jobPath}/sources`, { token: demoToken });
      equal(response.status, 200, "status");
      equal(response.json.length, 2, "source count");
      response.json.forEach((source) => checkSource(source, { full: false }));
      equal(response.json.map((source) => source.id), sources.map((source) => source.id), "order");
      equal(response.json[0].preview, TENDER_NOTICE.slice(0, 200), "preview");
      equal(response.json[0].char_count, TENDER_NOTICE.length, "char_count");
    });

    await test("GET sources/:sourceId returns the full source, 404 for an unknown one", async () => {
      const response = await call("GET", `${jobPath}/sources/${sources[1].id}`, { token: demoToken });
      equal(response.status, 200, "status");
      equal(response.json, sources[1], "source");
      expectError(await call("GET", `${jobPath}/sources/${UNKNOWN_ID}`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `${jobPath}/sources/nope`, { token: demoToken }), 404, "not_found");
      expectError(await call("DELETE", `${jobPath}/sources/${UNKNOWN_ID}`, { token: demoToken }), 404, "not_found");
    });

    await test("Adding sources updates the job's source_count and updated_at", async () => {
      const response = await call("GET", jobPath, { token: demoToken });
      equal(response.json.source_count, 2, "source_count");
      assert(Date.parse(response.json.updated_at) > Date.parse(job.updated_at), "updated_at did not move forward");
      equal(response.json.created_at, job.created_at, "created_at");
    });

    console.log("\nOutput style");

    await test("PUT /jobs/:jobId sets output_style and leaves the title alone", async () => {
      const response = await call("PUT", jobPath, { token: demoToken, body: { output_style: "bullet_points" } });
      equal(response.status, 200, "status");
      checkJob(response.json);
      equal(response.json.output_style, "bullet_points", "output_style");
      equal(response.json.title, jobTitle, "title");
      equal(response.json.source_count, 2, "source_count");
      const reread = await call("GET", jobPath, { token: demoToken });
      equal(reread.json, response.json, "saved job");
    });

    await test("PUT /jobs/:jobId rejects a bad style, an empty title, and an empty body", async () => {
      const put = (body) => call("PUT", jobPath, { token: demoToken, body });
      expectError(await put({ output_style: "haiku" }), 400, "validation_error");
      expectError(await put({ title: "  " }), 400, "validation_error");
      expectError(await put({}), 400, "validation_error");
      const reread = await call("GET", jobPath, { token: demoToken });
      equal(reread.json.output_style, "bullet_points", "output_style after the rejected requests");
      equal(reread.json.title, jobTitle, "title after the rejected requests");
    });

    console.log("\nChat");

    await test("POST messages rejects an empty or oversized question with 400 validation_error", async () => {
      const post = (body) => call("POST", `${jobPath}/messages`, { token: demoToken, body });
      expectError(await post({}), 400, "validation_error");
      expectError(await post({ content: "   " }), 400, "validation_error");
      expectError(await post({ content: "x".repeat(4001) }), 400, "validation_error");
      const messages = await call("GET", `${jobPath}/messages`, { token: demoToken });
      equal(messages.json, [], "messages after the rejected questions");
    });

    const exchanges = []; // { question, user, assistant }
    async function ask(question) {
      const response = await call("POST", `${jobPath}/messages`, { token: demoToken, body: { content: question } });
      equal(response.status, 201, "status");
      sameKeys(response.json, ["user_message", "assistant_message"], "response");
      const { user_message: user, assistant_message: assistant } = response.json;
      checkMessage(user, "user");
      checkMessage(assistant, "assistant");
      equal(user.content, question, "saved question");
      equal(user.job_id, job.id, "user job_id");
      equal(assistant.job_id, job.id, "assistant job_id");
      assert(Date.parse(assistant.created_at) >= Date.parse(user.created_at), "answer is dated before its question");
      for (const ref of assistant.citations) {
        assert(assistant.content.includes(`[${ref.number}]`), "missing reference marker");
        assert(sources.some(source => source.id === ref.source_id), "unknown source");
      }
      exchanges.push({ question, user, assistant });
      return assistant;
    }
    await test("Chat returns citations with exact source passages", async () => {
      const answer = await ask(QUESTION_HYGIENE);
      assert(answer.citations.some(ref => ref.excerpt.includes("five-star")), "missing evidence");
    });
    await test("An unrelated question has no citations", async () => {
      const answer = await ask(QUESTION_UNRELATED);
      equal(answer.content,"The approved sources do not cover this question.","insufficient evidence");
      equal(answer.citations,[],"citations");
    });
    // Email is built from a chat answer. Summary and Presentation are built
    // from the sources (see docs/specs/workspace.md).
    await test("Generate a saved email from the selected conversation", async () => {
      const answer = await ask(QUESTION_BOTH);
      const response = await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{message_id:answer.id,type_id:"email"}});
      equal(response.status,201,"status");
      equal(response.json.message_id,answer.id,"selected answer");
      assert(response.json.citations.length > 0,"missing evidence");
      const saved = await call("GET",jobPath + "/studio/outputs",{token:demoToken});
      equal(saved.json[0].id,response.json.id,"saved output");
    });
    await test("A type built from a chat answer is refused without one", async () => {
      const before = await call("GET",jobPath + "/studio/outputs",{token:demoToken});
      expectError(await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{type_id:"email"}}), 400, "validation_error", "Select a chat answer first.");
      const after = await call("GET",jobPath + "/studio/outputs",{token:demoToken});
      equal(after.json.length,before.json.length,"nothing saved");
    });
    await test("The type list says what each type is built from", async () => {
      const response = await call("GET", jobPath + "/studio/types", {token:demoToken});
      equal(response.status,200,"status");
      const kind = Object.fromEntries(response.json.map(type => [type.id, type.needs_chat]));
      equal(kind.presentation,false,"presentation");
      equal(kind.summary,false,"summary");
      equal(kind.email,true,"email");
    });
    await test("Generate a saved summary from the sources, with no chat answer", async () => {
      const response = await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{type_id:"summary"}});
      equal(response.status,201,"status");
      equal(response.json.message_id,null,"belongs to no answer");
      assert(response.json.citations.length > 0,"missing evidence");
      for (const ref of response.json.citations) {
        assert(response.json.content.includes(`[${ref.number}]`), "missing reference marker");
        const source = await call("GET", `${jobPath}/sources/${ref.source_id}`, { token: demoToken });
        equal(source.status,200,"cited source is in this project");
        equal(source.json.content.slice(ref.start, ref.end),ref.excerpt,"exact passage");
      }
      const saved = await call("GET",jobPath + "/studio/outputs",{token:demoToken});
      equal(saved.json[0].id,response.json.id,"saved output");
    });
    await test("A selected answer makes no difference to a type built from the sources", async () => {
      const answer = exchanges.at(-1).assistant;
      const response = await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{message_id:answer.id,type_id:"summary"}});
      equal(response.status,201,"status");
      equal(response.json.message_id,null,"belongs to no answer");
    });
    await test("A type the user creates keeps its kind and generates by it", async () => {
      const types = jobPath + "/studio/types";
      expectError(await call("POST", types, {token:demoToken,body:{title:"QA wrong kind",instructions:"Write one paragraph.",needs_chat:"no"}}), 400, "validation_error");
      expectError(await call("POST", types, {token:demoToken,body:{title:"QA empty kind",instructions:"Write one paragraph.",needs_chat:null}}), 400, "validation_error");
      const fromSources = await call("POST", types, {token:demoToken,body:{title:"QA overview",instructions:"Write an overview in two short paragraphs.",needs_chat:false}});
      equal(fromSources.status,201,"status");
      equal(fromSources.json.needs_chat,false,"saved kind");
      const unset = await call("POST", types, {token:demoToken,body:{title:"QA reply",instructions:"Write a short reply."}});
      equal(unset.status,201,"status");
      equal(unset.json.needs_chat,true,"a type saved without a kind needs a chat answer");
      const listed = await call("GET", types, {token:demoToken});
      equal(listed.json.find(type => type.id === fromSources.json.id).needs_chat,false,"listed kind");
      const output = await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{type_id:fromSources.json.id}});
      equal(output.status,201,"status");
      equal(output.json.message_id,null,"belongs to no answer");
      equal(output.json.title,"QA overview","type name");
      expectError(await call("POST", jobPath + "/studio/outputs", {token:demoToken,body:{type_id:unset.json.id}}), 400, "validation_error", "Select a chat answer first.");
    });

    await test("GET messages lists every question and answer, oldest first", async () => {
      const response = await call("GET", `${jobPath}/messages`, { token: demoToken });
      equal(response.status, 200, "status");
      const expected = exchanges.flatMap((exchange) => [exchange.user, exchange.assistant]);
      equal(response.json.length, expected.length, "message count");
      equal(response.json, expected, "messages");
      equal(response.json.map((message) => message.role), expected.map((_, i) => (i % 2 === 0 ? "user" : "assistant")), "roles");
    });

    console.log("\nExport");

    const exportLayout = ({ title, question, label, answer, sourcesBlock }) =>
      new RegExp(
        "^# " + escape(title) + "\\n\\n" +
        "\\*\\*Question:\\*\\* " + escape(question) + "\\n" +
        "\\*\\*Output style:\\*\\* " + escape(label) + "\\n" +
        "\\*\\*Exported:\\*\\* \\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z\\n\\n" +
        "---\\n\\n" + escape(answer) + "\\n\\n---\\n\\n" +
        "## Sources used\\n\\n" + escape(sourcesBlock) + "\\n$"
      );
    function escape(text) {
      return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    await test("GET export returns the latest answer in the contract's layout", async () => {
      const latest = exchanges[exchanges.length - 1];
      const response = await call("GET", `${jobPath}/export`, { token: demoToken });
      equal(response.status, 200, "status");
      sameKeys(response.json, ["filename", "mime_type", "content"], "export");
      equal(response.json.filename, "qa-check-harbourside-catering-tender-answer.md", "filename");
      equal(response.json.mime_type, "text/markdown", "mime_type");
      const layout = exportLayout({
        title: jobTitle,
        question: latest.question,
        label: "Chat answer",
        answer: latest.assistant.content,
        sourcesBlock: latest.assistant.citations.map(ref => `${ref.number}. ${ref.title}`).join("\n"),
      });
      assert(layout.test(response.json.content), `layout differs from the contract:\n${response.json.content}`);
    });

    await test("GET export?message_id= exports an earlier answer with its own question and style", async () => {
      const first = exchanges[0];
      const response = await call("GET", `${jobPath}/export?message_id=${first.assistant.id}`, { token: demoToken });
      equal(response.status, 200, "status");
      equal(response.json.filename, "qa-check-harbourside-catering-tender-answer.md", "filename");
      const layout = exportLayout({
        title: jobTitle,
        question: first.question,
        label: "Chat answer",
        answer: first.assistant.content,
        sourcesBlock: first.assistant.citations.map(ref => `${ref.number}. ${ref.title}`).join("\n"),
      });
      assert(layout.test(response.json.content), `layout differs from the contract:\n${response.json.content}`);
    });

    await test("GET export of an answer with no citations says no sources were used", async () => {
      const notCovered = exchanges[1];
      const response = await call("GET", `${jobPath}/export?message_id=${notCovered.assistant.id}`, { token: demoToken });
      equal(response.status, 200, "status");
      const layout = exportLayout({
        title: jobTitle,
        question: QUESTION_UNRELATED,
        label: "Chat answer",
        answer: notCovered.assistant.content,
        sourcesBlock: "No sources were used.",
      });
      assert(layout.test(response.json.content), `layout differs from the contract:\n${response.json.content}`);
    });

    await test("GET export?message_id= returns 404 not_found for a user message or an unknown id", async () => {
      expectError(await call("GET", `${jobPath}/export?message_id=${exchanges[0].user.id}`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `${jobPath}/export?message_id=${UNKNOWN_ID}`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `${jobPath}/export?message_id=nope`, { token: demoToken }), 404, "not_found");
    });

    console.log("\nRename, list order, source limit, removing a source");

    const renamed = `${QA_TITLE_PREFIX} Harbourside tender, final`;
    await test("PUT /jobs/:jobId renames the job and can set both fields at once", async () => {
      const response = await call("PUT", jobPath, { token: demoToken, body: { title: renamed, output_style: "faq" } });
      equal(response.status, 200, "status");
      checkJob(response.json);
      equal(response.json.title, renamed, "title");
      equal(response.json.output_style, "faq", "output_style");
    });

    await test("GET /jobs shows the job first (most recently updated) with 2 sources", async () => {
      const response = await call("GET", "/jobs", { token: demoToken });
      equal(response.status, 200, "status");
      response.json.forEach(checkJob);
      equal(response.json[0].id, job.id, "first job in the list");
      equal(response.json[0].title, renamed, "title");
      equal(response.json[0].source_count, 2, "source_count");
    });

    await test("The 11th source is rejected with 400 source_limit_reached", async () => {
      for (let n = 3; n <= 10; n += 1) {
        const response = await call("POST", `${jobPath}/sources`, {
          token: demoToken,
          body: { title: `Supplier quote ${n}`, content: `Quote ${n}: weekly linen hire is priced at ${n * 12} pounds per site.` },
        });
        equal(response.status, 201, `status for source ${n}`);
      }
      const eleventh = await call("POST", `${jobPath}/sources`, {
        token: demoToken,
        body: { title: "Supplier quote 11", content: "Quote 11: one source too many." },
      });
      equal(eleventh.status, 400, "status");
      equal(eleventh.json, { error: "source_limit_reached", message: "This job already has the maximum of 10 sources." }, "body");
      const list = await call("GET", `${jobPath}/sources`, { token: demoToken });
      equal(list.json.length, 10, "source count after the rejected request");
      equal(list.json.slice(0, 2).map((source) => source.id), sources.map((source) => source.id), "first two sources keep their order");
    });

    await test("DELETE sources/:sourceId removes the source; earlier answers keep their citations", async () => {
      const response = await call("DELETE", `${jobPath}/sources/${sources[1].id}`, { token: demoToken });
      equal(response.status, 204, "status");
      equal(response.text, "", "body");
      expectError(await call("GET", `${jobPath}/sources/${sources[1].id}`, { token: demoToken }), 404, "not_found");
      const list = await call("GET", `${jobPath}/sources`, { token: demoToken });
      equal(list.json.length, 9, "source count");
      const reread = await call("GET", jobPath, { token: demoToken });
      equal(reread.json.source_count, 9, "job source_count");
      const messages = await call("GET", `${jobPath}/messages`, { token: demoToken });
      const original = exchanges.at(-1).assistant;
      equal(messages.json.find(row => row.id === original.id).citations,original.citations,"saved citations");
    });

    console.log("\nSecond user cannot reach the demo user's data");

    await test("The second user's job list has none of the demo user's jobs", async () => {
      const response = await call("GET", "/jobs", { token: qaToken });
      equal(response.status, 200, "status");
      const demoIds = [job.id, ...seededJobs.map((seeded) => seeded.id)];
      assert(response.json.every((item) => !demoIds.includes(item.id)), "a demo job is in the second user's list");
      assert(response.json.every((item) => !SEEDED_TITLES.includes(item.title)), "a seeded title is in the second user's list");
    });

    await test("The second user gets 404 not_found on every route of a demo job", async () => {
      const targets = [job.id, ...seededJobs.map((seeded) => seeded.id)];
      for (const id of targets) {
        const path = `/jobs/${id}`;
        expectError(await call("GET", path, { token: qaToken }), 404, "not_found");
        expectError(await call("PUT", path, { token: qaToken, body: { title: "Taken over" } }), 404, "not_found");
        expectError(await call("DELETE", path, { token: qaToken }), 404, "not_found");
        expectError(await call("GET", `${path}/sources`, { token: qaToken }), 404, "not_found");
        expectError(await call("POST", `${path}/sources`, { token: qaToken, body: { title: "Planted", content: "Planted text." } }), 404, "not_found");
        expectError(await call("GET", `${path}/sources/${sources[0].id}`, { token: qaToken }), 404, "not_found");
        expectError(await call("DELETE", `${path}/sources/${sources[0].id}`, { token: qaToken }), 404, "not_found");
        expectError(await call("GET", `${path}/messages`, { token: qaToken }), 404, "not_found");
        expectError(await call("POST", `${path}/messages`, { token: qaToken, body: { content: "What is in here?" } }), 404, "not_found");
        expectError(await call("GET", `${path}/export`, { token: qaToken }), 404, "not_found");
        expectError(await call("GET", `${path}/studio/outputs`, { token: qaToken }), 404, "not_found");
        expectError(await call("POST", `${path}/studio/outputs`, { token: qaToken, body: { type_id: "summary" } }), 404, "not_found");
        expectError(await call("POST", `${path}/studio/types`, { token: qaToken, body: { title: "Planted", instructions: "Planted.", needs_chat: false } }), 404, "not_found");
      }
    });

    await test("The demo user's jobs are untouched after the second user's attempts", async () => {
      const response = await call("GET", "/jobs", { token: demoToken });
      const titles = response.json.map((item) => item.title);
      assert(titles.includes(renamed), "the test job is gone or renamed");
      SEEDED_TITLES.forEach((title) => assert(titles.includes(title), `seeded job missing: ${title}`));
      const reread = await call("GET", jobPath, { token: demoToken });
      equal(reread.json.source_count, 9, "source_count");
    });

    await test("Each user's own job stays private the other way round too", async () => {
      const created = await call("POST", "/jobs", { token: qaToken, body: { title: `${QA_TITLE_PREFIX} second user's job` } });
      equal(created.status, 201, "status");
      const mine = await call("GET", "/jobs", { token: qaToken });
      assert(mine.json.some((item) => item.id === created.json.id), "the second user cannot see their own job");
      expectError(await call("GET", `/jobs/${created.json.id}`, { token: demoToken }), 404, "not_found");
      const demoList = await call("GET", "/jobs", { token: demoToken });
      assert(demoList.json.every((item) => item.id !== created.json.id), "the demo user can see the second user's job");
      const removed = await call("DELETE", `/jobs/${created.json.id}`, { token: qaToken });
      equal(removed.status, 204, "delete status");
    });

    console.log("\nDelete");

    await test("DELETE /jobs/:jobId removes the job and everything in it", async () => {
      const response = await call("DELETE", jobPath, { token: demoToken });
      equal(response.status, 204, "status");
      equal(response.text, "", "body");
      expectError(await call("GET", jobPath, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `${jobPath}/sources`, { token: demoToken }), 404, "not_found");
      expectError(await call("GET", `${jobPath}/messages`, { token: demoToken }), 404, "not_found");
      expectError(await call("DELETE", jobPath, { token: demoToken }), 404, "not_found");
      const list = await call("GET", "/jobs", { token: demoToken });
      assert(list.json.every((item) => item.id !== job.id), "the deleted job is still listed");
      equal(list.json.filter((item) => SEEDED_TITLES.includes(item.title)).length, 2, "seeded jobs still present");
    });

    await test("An address outside the contract returns 404 in the error shape", async () => {
      expectError(await call("GET", "/nothing-here"), 404, "not_found");
    });
  } finally {
    // Clean up: every job this run created, then the temporary second user.
    if (demoToken) {
      for (const id of createdJobIds) {
        await call("DELETE", `/jobs/${id}`, { token: demoToken }).catch(() => {});
      }
    }
    if (createdQaUser) {
      await deleteQaUser(getAdminClient(), createdQaUser.id).catch((err) =>
        console.log(`Could not delete the temporary user: ${err.message}`)
      );
    }
  }
}

run()
  .catch((err) => {
    failed += 1;
    failures.push(`Run stopped early: ${err.message}`);
    console.log(`\n  STOPPED  ${err.message}`);
  })
  .finally(() => {
    console.log(`\n${passed}/${passed + failed} passed`);
    if (failures.length > 0) {
      console.log("\nFailures:");
      failures.forEach((failure) => console.log(`  - ${failure}`));
    }
    process.exit(failed > 0 ? 1 : 0);
  });
