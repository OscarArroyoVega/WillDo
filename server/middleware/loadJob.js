// Loads the job named in the path (:jobId) and puts it on req.job.
// Answers 404 if the id is not a UUID, the job does not exist, or it belongs
// to another user (row-level security hides other users' jobs).

const { JOB_COLUMNS, isUuid, notFound, unwrap } = require("../lib/http");

async function loadJob(req, res, next) {
  const { jobId } = req.params;
  if (!isUuid(jobId)) throw notFound("Job not found.");

  const job = unwrap(
    await req.supabase.from("jobs").select(JOB_COLUMNS).eq("id", jobId).maybeSingle()
  );
  if (!job) throw notFound("Job not found.");

  req.job = job;
  next();
}

module.exports = loadJob;
