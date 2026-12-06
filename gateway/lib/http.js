// Small helpers shared by every route file: errors, input checks, and the
// exact JSON shapes from docs/archive/api-contract.md.

// An error that the error handler in index.js turns into
// { "error": code, "message": message } with the given status.
class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const notFound = (message = "Not found.") => new HttpError(404, "not_found", message);
const invalid = (message) => new HttpError(400, "validation_error", message);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (value) => typeof value === "string" && UUID.test(value);

// Supabase returns { data, error } instead of throwing. This throws on error
// so the error handler can answer with a 500.
function unwrap({ data, error }) {
  if (error?.code === "WD010") throw invalid("A project can hold up to 10 sources.");
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
}

// Trims a required text field and checks its length. Throws a 400 if it fails.
function requiredText(value, name, maxLength) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw invalid(`${name} is required.`);
  if (text.length > maxLength) {
    throw invalid(`${name} must be ${maxLength.toLocaleString("en-GB")} characters or fewer.`);
  }
  return text;
}

const iso = (timestamp) => new Date(timestamp).toISOString();

// --- Response shapes. user_id is never returned. ---

// chat_model, chunking, chunking_options and chat_cleared_at are the chat
// settings (migrations 005 and 006). They are loaded with the job but only
// /chat returns them.
const JOB_COLUMNS =
  "id, title, output_style, chat_model, chunking, chunking_options, chat_cleared_at, created_at, updated_at, sources(count)";

function toJob(row) {
  return {
    id: row.id,
    title: row.title,
    output_style: row.output_style,
    source_count: row.sources?.[0]?.count ?? 0,
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
  };
}

function toSource(row, { withContent }) {
  const source = {
    id: row.id,
    job_id: row.job_id,
    title: row.title,
    kind: row.kind,
    file_name: row.file_name,
    url: row.url ?? null,
    char_count: row.char_count,
    preview: row.content.slice(0, 200),
  };
  if (withContent) source.content = row.content;
  source.created_at = iso(row.created_at);
  return source;
}

function toMessage(row) {
  return {
    id: row.id,
    job_id: row.job_id,
    role: row.role,
    content: row.content,
    output_style: row.output_style,
    engine: row.engine,
    citations: row.citations || [],
    created_at: iso(row.created_at),
  };
}

// Limits a query on messages to the ones after the user last cleared the
// conversation. The time is passed back exactly as the database gave it.
const sinceClear = (query, job) =>
  job.chat_cleared_at ? query.gt("created_at", job.chat_cleared_at) : query;

// Sets a job's updated_at to now.
async function touchJob(supabase, jobId) {
  unwrap(
    await supabase.from("jobs").update({ updated_at: new Date().toISOString() }).eq("id", jobId)
  );
}

module.exports = {
  HttpError,
  notFound,
  invalid,
  isUuid,
  unwrap,
  requiredText,
  JOB_COLUMNS,
  toJob,
  toSource,
  toMessage,
  sinceClear,
  touchJob,
};
