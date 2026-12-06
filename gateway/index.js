// WillDo backend — Express server entry point.

require("./env").loadEnv();

const express = require("express");
const cors = require("cors");

const requireAuth = require("./middleware/auth");
const loadJob = require("./middleware/loadJob");
const healthRouter = require("./routes/health");
const jobsRouter = require("./routes/jobs");
const sourcesRouter = require("./routes/sources");
const messagesRouter = require("./routes/messages");
const exportRouter = require("./routes/export");
const { HttpError } = require("./lib/http");

const PORT = 3101;
const app = express();

// Browser addresses allowed to call this API. Defaults to the Vite dev server.
// Set CLIENT_ORIGIN (comma-separated) only if the frontend runs on another port.
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));

// Public.
app.use("/api/health", healthRouter);

// Everything under /api/jobs needs a valid Supabase token.
app.use("/api/jobs", requireAuth);
app.use("/api/jobs/:jobId/sources", loadJob, sourcesRouter);
app.use("/api/jobs/:jobId/messages", loadJob, messagesRouter);
app.use("/api/jobs/:jobId/chat", loadJob, require("./routes/chat"));
app.use("/api/jobs/:jobId/connections", loadJob, require("./routes/connections"));
app.use("/api/jobs/:jobId/studio", loadJob, require("./routes/studio"));
app.use("/api/jobs/:jobId/export", loadJob, exportRouter);
app.use("/api/jobs", jobsRouter);

// Any other address.
app.use((req, res) => {
  res.status(404).json({ error: "not_found", message: "Not found." });
});

// Every error ends up here and leaves as { error, message }.
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ error: "validation_error", message: "The request body must be valid JSON." });
  }
  if (err.type === "entity.too.large") {
    return res
      .status(400)
      .json({ error: "validation_error", message: "The request body must be 1 MB or smaller." });
  }
  console.error(err);
  res.status(500).json({ error: "server_error", message: "Something went wrong on the server." });
});

const server = app.listen(PORT, () => {
  console.log(`WillDo API listening on http://localhost:${PORT}/api`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`ERROR: port ${PORT} is already in use. Stop the other process and try again.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
