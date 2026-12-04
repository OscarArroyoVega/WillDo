import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../api/client.js';
import JobHeader from '../components/JobHeader.jsx';
import EvidenceDialog from '../components/EvidenceDialog.jsx';
import SourcesPanel from '../components/SourcesPanel.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import OutputPanel from '../components/OutputPanel.jsx';
import { ErrorMessage } from '../components/ui.jsx';

// /app/jobs/:id — the job workspace.
// The key makes React start fresh when the user moves to a different job.
export default function JobWorkspacePage() {
  const { id } = useParams();
  return <Workspace key={id} jobId={id} />;
}

function Workspace({ jobId }) {
  const api = useApi();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [sources, setSources] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadError, setLoadError] = useState('');

  // Which form is open: 'rename', 'delete', 'source', or null. Only one at a time.
  const [openForm, setOpenForm] = useState(null);

  // The answer picked in the chat. null means "show the latest answer".
  const [selectedId, setSelectedId] = useState(null);

  const [sending, setSending] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [chatError, setChatError] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [types, setTypes] = useState([]);
  const [outputs, setOutputs] = useState([]);
  const [reference, setReference] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getJob(jobId),
      api.listSources(jobId),
      api.listMessages(jobId),
      api.listConnections(jobId),
      api.listTypes(jobId),
      api.listOutputs(jobId),
    ])
      .then(([loadedJob, loadedSources, loadedMessages, connections, formats, documents]) => {
        if (!active) return;
        setCatalog(connections);
        setTypes(formats);
        setOutputs(documents);
        setJob(loadedJob);
        setSources(loadedSources);
        setMessages(loadedMessages);
      })
      .catch((err) => {
        if (active) setLoadError(err.message);
      });
    return () => {
      active = false;
    };
  }, [api, jobId]);

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-3 px-4 py-10">
        <ErrorMessage message={loadError} testId="job-load-error" />
        <Link to="/app/jobs" className="text-sm font-medium text-indigo-600 hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  if (!job) {
    return <p className="px-4 py-10 text-center text-sm text-neutral-500">Loading project…</p>;
  }

  // The output box shows the answer picked in the chat, or else the latest one.
  const answers = messages.filter((message) => message.role === 'assistant');
  const latestAnswer = answers.length > 0 ? answers[answers.length - 1] : null;
  const shownAnswer = answers.find((message) => message.id === selectedId) || latestAnswer;

  async function handleRename(title) {
    const updated = await api.updateJob(jobId, { title });
    setJob(updated);
    setOpenForm(null);
  }

  async function handleDelete() {
    await api.deleteJob(jobId);
    navigate('/app/jobs', { replace: true });
  }

  async function handleConnect(body) {
    const source = await api.connect(jobId, body);
    setSources((current) => [...current.filter((item) => item.id !== source.id), source]);
    setOpenForm(null);
  }

  async function handleAddSource(source) {
    const created = await api.createSource(jobId, source);
    // The list only needs the summary fields, not the full text.
    const { content: _content, ...listItem } = created;
    setSources((current) => [...current, listItem]);
    setOpenForm(null);
  }

  async function handleRemoveSource(source) {
    await api.deleteSource(jobId, source.id);
    setSources((current) => current.filter((item) => item.id !== source.id));
  }

  async function handleSend(question) {
    setChatError('');
    setSending(true);
    setPendingQuestion(question);
    try {
      // This call can take up to two minutes. There is no timeout on it.
      const result = await api.sendMessage(jobId, question);
      setMessages((current) => [...current, result.user_message, result.assistant_message]);
      setSelectedId(null); // the new answer goes straight into the output box
      return true;
    } catch (err) {
      setChatError(err.message);
      return false;
    } finally {
      setSending(false);
      setPendingQuestion('');
    }
  }

  async function openReference(ref) {
    if (ref.excerpt) {
      setReference(ref);
      return;
    }
    try {
      const source = await api.getSource(jobId, ref.source_id);
      setReference({ ...ref, excerpt: source.content });
    } catch {
      setReference(ref);
    }
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col gap-4 px-4 py-4">
      <div className="shrink-0 space-y-3">
        <Link to="/app/jobs" className="text-sm text-neutral-500 hover:text-[#0a0a0a]">
          ← All projects
        </Link>
        <JobHeader
          job={job}
          mode={openForm === 'rename' || openForm === 'delete' ? openForm : null}
          onModeChange={setOpenForm}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      </div>

      <div className="workspace-grid">
        <SourcesPanel
          catalog={catalog}
          project={job.title}
          onConnect={handleConnect}
          sources={sources}
          formOpen={openForm === 'source'}
          onOpenForm={() => setOpenForm('source')}
          onCloseForm={() => setOpenForm(null)}
          onAdd={handleAddSource}
          onRemove={handleRemoveSource}
        />
        <ChatPanel
          messages={messages}
          hasSources={sources.length > 0}
          sending={sending}
          pendingQuestion={pendingQuestion}
          error={chatError}
          shownId={shownAnswer ? shownAnswer.id : null}
          onReference={openReference}
          onSend={handleSend}
          onSelect={(message) => setSelectedId(message.id)}
        />
        <OutputPanel
          api={api}
          projectId={jobId}
          message={shownAnswer}
          types={types}
          setTypes={setTypes}
          outputs={outputs}
          setOutputs={setOutputs}
          onReference={openReference}
        />
        <EvidenceDialog reference={reference} onClose={() => setReference(null)} />
      </div>
    </div>
  );
}
