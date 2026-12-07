import { useMemo, useRef } from 'react';
import { useSession } from '../auth/SessionProvider.jsx';

// Every backend call in the app goes through this file.
// Paths and bodies match docs/specs/workspace.md exactly.
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3101/api').replace(/\/$/,'');

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request(getToken, method, path, body) {
  const headers = {};
  const token = getToken ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  // No timeout is set on purpose: asking a question can take up to two minutes.
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'network_error',
      'Could not reach the server. Check that the backend is running on port 3101.',
      0
    );
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // The contract's error shape is { error, message }. Show its message as is.
    const fallback =
      response.status === 413
        ? 'That is too large to send. A source can hold at most 50,000 characters.'
        : `Something went wrong (status ${response.status}).`;
    throw new ApiError(data?.error || 'server_error', data?.message || fallback, response.status);
  }

  return data;
}

function createApi(getToken) {
  const call = (method, path, body) => request(getToken, method, path, body);

  return {
    // Public: the only call that sends no token.
    getHealth: () => request(null, 'GET', '/health'),

    // Jobs
    listJobs: () => call('GET', '/jobs'),
    createJob: (title) => call('POST', '/jobs', { title }),
    getJob: (jobId) => call('GET', `/jobs/${jobId}`),
    // `changes` holds title, output_style, or both.
    updateJob: (jobId, changes) => call('PUT', `/jobs/${jobId}`, changes),
    deleteJob: (jobId) => call('DELETE', `/jobs/${jobId}`),

    // Sources
    listSources: (jobId) => call('GET', `/jobs/${jobId}/sources`),
    // `source` is { title, content, kind, file_name }.
    createSource: (jobId, source) => call('POST', `/jobs/${jobId}/sources`, source),
    getSource: (jobId, sourceId) => call('GET', `/jobs/${jobId}/sources/${sourceId}`),
    deleteSource: (jobId, sourceId) => call('DELETE', `/jobs/${jobId}/sources/${sourceId}`),

    listConnections: id => call('GET', `/jobs/${id}/connections`),
    connect: (id, body) => call('POST', `/jobs/${id}/connections`, body),
    listTypes: id => call('GET', `/jobs/${id}/studio/types`),
    draftType: (id, brief) => call('POST', `/jobs/${id}/studio/types/draft`, {brief}),
    saveType: (id, draft) => call('POST', `/jobs/${id}/studio/types`, draft),
    listOutputs: id => call('GET', `/jobs/${id}/studio/outputs`),
    // Leave message_id out for a type built from the sources (needs_chat false).
    generate: (id, type_id, message_id) => call('POST', `/jobs/${id}/studio/outputs`, {type_id,message_id}),

    // Chat
    listMessages: (jobId) => call('GET', `/jobs/${jobId}/messages`),
    // Returns { user_message, assistant_message }. Can take up to two minutes.
    sendMessage: (jobId, content) => call('POST', `/jobs/${jobId}/messages`, { content }),

    // Chat settings: { models, model, chunking }. The lists come from the
    // server; the browser only sends back values from them.
    getChat: (jobId) => call('GET', `/jobs/${jobId}/chat`),
    // `changes` holds model, chunking ({ method, size, overlap, passages },
    // any of them), or both.
    saveChat: (jobId, changes) => call('PUT', `/jobs/${jobId}/chat`, changes),
    // Starts the conversation again. Saved outputs stay.
    clearChat: (jobId) => call('POST', `/jobs/${jobId}/chat/clear`),

    // Export. Leave messageId out to export the most recent answer.
    // Returns { filename, mime_type, content }.
    exportJob: (jobId, messageId) =>
      call(
        'GET',
        `/jobs/${jobId}/export` +
          (messageId ? `?message_id=${encodeURIComponent(messageId)}` : '')
      ),
  };
}

// Returns the API functions bound to the signed-in user's current token.
// The token is read at call time, so a refreshed token is picked up without
// the functions changing identity (which would re-run page effects).
export function useApi() {
  const { accessToken } = useSession();
  const tokenRef = useRef(accessToken);
  tokenRef.current = accessToken;
  return useMemo(() => createApi(() => tokenRef.current), []);
}
