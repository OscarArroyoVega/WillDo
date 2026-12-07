import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { useApi } from '../api/client.js';
import EvidenceDialog from '../components/EvidenceDialog.jsx';
import SourcesPanel from '../components/SourcesPanel.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import OutputPanel from '../components/OutputPanel.jsx';
import { ErrorMessage, countLabel } from '../components/ui.jsx';

// /app/jobs/:id — the job workspace.
// The key makes React start fresh when the user moves to a different job.
export default function JobWorkspacePage() {
  const { id } = useParams();
  return <Workspace key={id} jobId={id} />;
}

function Workspace({ jobId }) {
  const api = useApi();
  const { setHeaderProject } = useOutletContext();

  const [job, setJob] = useState(null);
  const [sources, setSources] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadError, setLoadError] = useState('');

  // The answer picked in the chat. null means "show the latest answer".
  const [selectedId, setSelectedId] = useState(null);

  const [sending, setSending] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [chatError, setChatError] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [types, setTypes] = useState([]);
  const [outputs, setOutputs] = useState([]);
  const [reference, setReference] = useState(null);
  // The chat menus and what this project picked: { models, model, chunking }.
  const [chat, setChat] = useState(null);
  // Full source texts already fetched, by source id. A source is a snapshot,
  // so its text never changes.
  const texts = useRef(new Map());
  // Counts openings of the text window, so a slow fetch cannot fill or
  // reopen a window the user has moved on from.
  const opened = useRef(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getJob(jobId),
      api.listSources(jobId),
      api.listMessages(jobId),
      api.listConnections(jobId),
      api.listTypes(jobId),
      api.listOutputs(jobId),
      api.getChat(jobId),
    ])
      .then(([loadedJob, loadedSources, loadedMessages, connections, formats, documents, chatSettings]) => {
        if (!active) return;
        setChat(chatSettings);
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

  // Puts this project's name in the top bar, where it can be renamed.
  const title = job?.title;
  useEffect(() => {
    if (!title) return undefined;
    setHeaderProject({
      title,
      onRename: async (next) => setJob(await api.updateJob(jobId, { title: next })),
    });
    return () => setHeaderProject(null);
  }, [api, jobId, title, setHeaderProject]);

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-3 px-4 py-10">
        <ErrorMessage message={loadError} testId="job-load-error" />
        <Link to="/app/jobs" className="text-link">
          Back to projects
        </Link>
      </div>
    );
  }

  if (!job) {
    return <p className="px-4 py-10 text-center text-sm">Loading project…</p>;
  }

  // The output box shows the answer picked in the chat, or else the latest one.
  const answers = messages.filter((message) => message.role === 'assistant');
  const latestAnswer = answers.length > 0 ? answers[answers.length - 1] : null;
  const shownAnswer = answers.find((message) => message.id === selectedId) || latestAnswer;

  async function handleConnect(body) {
    const source = await api.connect(jobId, body);
    setSources((current) => [...current.filter((item) => item.id !== source.id), source]);
  }

  async function handleAddSource(source) {
    const created = await api.createSource(jobId, source);
    // The list only needs the summary fields, not the full text.
    const { content: _content, ...listItem } = created;
    setSources((current) => [...current, listItem]);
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

  async function loadSource(sourceId) {
    if (!texts.current.has(sourceId))
      texts.current.set(sourceId, await api.getSource(jobId, sourceId));
    return texts.current.get(sourceId);
  }

  function closeReference() {
    opened.current += 1;
    setReference(null);
  }

  // A reference number opens the whole source, scrolled to the passage the
  // answer used, which is highlighted. The saved passage shows at once and
  // the rest of the text follows.
  // Saves a new model or chunking setting for this project. May throw.
  async function handleChatSetting(changes) {
    setChat(await api.saveChat(jobId, changes));
  }

  // Starts the conversation again. Saved outputs stay. May throw.
  async function handleClearChat() {
    await api.clearChat(jobId);
    setMessages([]);
    setSelectedId(null);
    setChatError('');
  }

  async function openReference(ref) {
    const turn = ++opened.current;
    if (ref.excerpt) setReference(ref);
    let source;
    try {
      source = await loadSource(ref.source_id);
    } catch (err) {
      if (turn !== opened.current) return;
      setReference({
        ...ref,
        note: !ref.excerpt
          ? ''
          : err.status === 404
            ? 'This source is no longer in the project. Only the passage saved with the answer is shown.'
            : 'The full source could not be loaded. Only the passage saved with the answer is shown.',
      });
      return;
    }
    if (turn !== opened.current) return;
    if (!ref.excerpt) {
      // An older answer saved the source only, not a passage.
      setReference({ ...ref, text: source.content });
      return;
    }
    const saved = source.content.slice(ref.start, ref.end) === ref.excerpt;
    const start = saved ? ref.start : source.content.indexOf(ref.excerpt);
    setReference(
      start < 0
        ? ref
        : { ...ref, text: source.content, start, end: start + ref.excerpt.length },
    );
  }

  // Opens the whole text of a source in the same window as a reference.
  async function openSourceText(source) {
    const turn = ++opened.current;
    const full = await loadSource(source.id);
    if (turn !== opened.current) return;
    setReference({
      label: source.kind === 'youtube' ? 'Transcript' : 'Source text',
      title: full.title,
      locator: countLabel(full.char_count, 'character', 'characters'),
      text: full.content,
    });
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div className="workspace-grid">
        <SourcesPanel
          catalog={catalog}
          project={job.title}
          onConnect={handleConnect}
          sources={sources}
          onAdd={handleAddSource}
          onRemove={handleRemoveSource}
          onOpenText={openSourceText}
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
          settings={chat}
          onSetting={handleChatSetting}
          onClear={handleClearChat}
        />
        <OutputPanel
          api={api}
          projectId={jobId}
          hasSources={sources.length > 0}
          message={shownAnswer}
          types={types}
          setTypes={setTypes}
          outputs={outputs}
          setOutputs={setOutputs}
          onReference={openReference}
          sourceTextOpen={reference !== null}
        />
        <EvidenceDialog reference={reference} onClose={closeReference} />
      </div>
    </div>
  );
}
