import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api/client.js';
import NewJobForm from '../components/NewJobForm.jsx';
import { ErrorMessage, countLabel, primaryButtonClass } from '../components/ui.jsx';

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// /app/jobs — the list of the signed-in user's jobs, newest first.
export default function JobsPage() {
  const api = useApi();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState(null); // null while loading
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listJobs()
      .then((list) => {
        if (active) setJobs(list);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [api]);

  async function handleCreate(title) {
    const job = await api.createJob(title);
    navigate(`/app/jobs/${job.id}`);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[26px] leading-[44px]">Your projects</h1>
        <button
          type="button"
          data-testid="new-job-button"
          onClick={() => setShowForm(true)}
          className={primaryButtonClass}
        >
          New project
        </button>
      </div>

      {showForm && (
        <div className="mt-6">
          <NewJobForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
        </div>
      )}

      <div className="mt-6">
        <ErrorMessage message={error} />

        {!error && jobs === null && <p className="text-sm">Loading projects…</p>}

        {jobs !== null && jobs.length === 0 && (
          <p
            data-testid="jobs-empty"
            className="border border-dashed border-[#111111] px-6 py-10 text-center text-sm"
          >
            No projects yet. Create your first project to get started.
          </p>
        )}

        {jobs !== null && jobs.length > 0 && (
          <ul className="space-y-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <Link
                  to={`/app/jobs/${job.id}`}
                  data-testid="job-card"
                  className="card block px-5 py-4"
                >
                  <div className="text-base font-semibold">{job.title}</div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-[13px]">
                    <span>{countLabel(job.source_count, 'source', 'sources')}</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {formatDate(job.updated_at)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
