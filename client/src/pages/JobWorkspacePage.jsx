import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../api/client.js';
import JobHeader from '../components/JobHeader.jsx';
import StylePicker from '../components/StylePicker.jsx';
import SourcesPanel from '../components/SourcesPanel.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import OutputPanel from '../components/OutputPanel.jsx';
import { downloadFile } from '../components/download.js';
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

  const [savingStyle, setSavingStyle] = useState(false);
  const [styleError, setStyleError] = useState('');
  // The style save in flight, if any. A question waits for it, so the answer
  // is always written in the style the user sees selected.
  const styleSave = useRef(Promise.resolve());

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.getJob(jobId), api.listSources(jobId), api.listMessages(jobId)])
      .then(([loadedJob, loadedSources, loadedMessages]) => {
        if (!active) return;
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
          Back to jobs
        </Link>
      </div>
    );
  }

  if (!job) {
    return <p className="px-4 py-10 text-center text-sm text-neutral-500">Loading job…</p>;
  }

  // The output box shows the answer picked in the chat, or else the latest one.
  const answers = messages.filter((message) => message.role === 'assistant');
  const latestAnswer = answers.length > 0 ? answers[answers.length - 1] : null;
  const shownAnswer = answers.find((message) => message.id === selectedId) || latestAnswer;
  const showingLatest = !shownAnswer || shownAnswer.id === latestAnswer.id;

  async function handleRename(title) {
    const updated = await api.updateJob(jobId, { title });
    setJob(updated);
    setOpenForm(null);
  }

  async function handleDelete() {
    await api.deleteJob(jobId);
    navigate('/app/jobs', { replace: true });
  }

  function handleStyleChange(outputStyle) {
    if (outputStyle === job.output_style) return;
    const previous = job.output_style;
    setStyleError('');
    setSavingStyle(true);
    setJob((current) => ({ ...current, output_style: outputStyle })); // show it at once

    styleSave.current = api
      .updateJob(jobId, { output_style: outputStyle })
      .then((updated) => setJob(updated))
      .catch((err) => {
        setJob((current) => ({ ...current, output_style: previous }));
        setStyleError(err.message);
      })
      .finally(() => setSavingStyle(false));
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
      await styleSave.current;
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

  async function handleExport() {
    setExportError('');
    setExporting(true);
    try {
      // message_id is only sent when an earlier answer is shown.
      const file = await api.exportJob(jobId, showingLatest ? undefined : shownAnswer.id);
      downloadFile(file);
    } catch (err) {
      setExportError(err.message);
    }
    setExporting(false);
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col gap-4 px-4 py-4">
      <div className="shrink-0 space-y-3">
        <Link to="/app/jobs" className="text-sm text-neutral-500 hover:text-[#0a0a0a]">
          ← All jobs
        </Link>
        <JobHeader
          job={job}
          mode={openForm === 'rename' || openForm === 'delete' ? openForm : null}
          onModeChange={setOpenForm}
          onRename={handleRename}
          onDelete={handleDelete}
        />
        <StylePicker value={job.output_style} onChange={handleStyleChange} disabled={savingStyle} />
        <ErrorMessage message={styleError} testId="style-error" />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-1">
        <SourcesPanel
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
          onSend={handleSend}
          onSelect={(message) => setSelectedId(message.id)}
        />
        <OutputPanel
          message={shownAnswer}
          isLatest={showingLatest}
          exporting={exporting}
          error={exportError}
          onExport={handleExport}
        />
      </div>
    </div>
  );
}
