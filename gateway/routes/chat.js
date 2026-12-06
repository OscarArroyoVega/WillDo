// /api/jobs/:jobId/chat — the project's chat settings, and clearing the
// conversation. index.js runs loadJob first, so req.job is the user's job.

const express = require("express");
const {
  METHODS,
  SIZES,
  OVERLAPS,
  SENSITIVITIES,
  PASSAGES,
  normalize,
} = require("../lib/chunking");
const { chatMenu, chatModel } = require("../lib/claude");
const { JOB_COLUMNS, invalid, unwrap } = require("../lib/http");

const router = express.Router();

const chunkingOf = (job) => normalize({ method: job.chunking, ...job.chunking_options });

// The menus, and what this project has picked. The browser only ever sees
// ids, labels and notes: never keys or anything else.
async function settings(job) {
  return {
    models: await chatMenu(),
    model: chatModel(job.chat_model),
    chunking: {
      methods: METHODS,
      sizes: SIZES,
      overlaps: OVERLAPS,
      sensitivities: SENSITIVITIES.map(({ id, label }) => ({ id, label })),
      passages: PASSAGES,
      value: chunkingOf(job),
    },
  };
}

router.get("/", async (req, res) => {
  res.json(await settings(req.job));
});

// PUT — change the model, the chunking, or both. `chunking` may hold any of
// method, size, overlap, sensitivity and passages. A value that is not on the server's
// lists is refused and nothing is saved.
router.put("/", async (req, res) => {
  const body = req.body || {};
  const changes = {};
  if (body.model !== undefined) {
    if (!(await chatMenu()).some((model) => model.id === body.model))
      throw invalid("That model is not available.");
    changes.chat_model = body.model;
  }
  if (body.chunking !== undefined) {
    const asked = body.chunking;
    if (!asked || typeof asked !== "object" || Array.isArray(asked))
      throw invalid("chunking must be an object.");
    const lists = {
      method: METHODS.map((method) => method.id),
      size: SIZES,
      overlap: OVERLAPS,
      sensitivity: SENSITIVITIES.map((level) => level.id),
      passages: PASSAGES,
    };
    const next = chunkingOf(req.job);
    for (const [name, value] of Object.entries(asked)) {
      if (!lists[name]) throw invalid(`chunking.${name} is not a setting.`);
      if (!lists[name].includes(value)) throw invalid(`That chunking ${name} is not available.`);
      next[name] = value;
    }
    const { method, ...options } = next;
    changes.chunking = method;
    changes.chunking_options = options;
  }
  if (!Object.keys(changes).length) throw invalid("Send a model or a chunking setting.");
  const job = unwrap(
    await req.supabase
      .from("jobs")
      .update(changes)
      .eq("id", req.job.id)
      .select(JOB_COLUMNS)
      .single(),
  );
  res.json(await settings(job));
});

// POST /clear — start the conversation again. Nothing is deleted, because
// saved outputs belong to the answers they were made from. The project
// remembers the time of its latest message; older messages are no longer
// listed or sent to the model.
router.post("/clear", async (req, res) => {
  const latest = unwrap(
    await req.supabase
      .from("messages")
      .select("created_at")
      .eq("job_id", req.job.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  // The time goes back exactly as the database gave it, so no precision is lost.
  if (latest)
    unwrap(
      await req.supabase
        .from("jobs")
        .update({ chat_cleared_at: latest.created_at })
        .eq("id", req.job.id),
    );
  res.status(204).end();
});

module.exports = router;
