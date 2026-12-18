import { http, ApiError, BASE_URL } from './client.js';

// Spring emits compact "event:token" and may write String tokens verbatim.
// Preserve leading whitespace for those tokens, including code indentation.
function frameData(frame) {
  const lines = frame.split('\n');
  const header = lines.find((line) => line.startsWith('event:')) ?? '';
  const name = header.slice(6).trim();
  const compactToken = header === 'event:token';
  const data = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => (compactToken ? line.slice(5) : line.slice(5).replace(/^ /, '')))
    .join('\n');
  return { name, data };
}

function tokenText(raw) {
  if (raw.trimStart().startsWith('"')) {
    try {
      return JSON.parse(raw);
    } catch {
      /* unquoted text containing a quote */
    }
  }
  return raw;
}

// The final assistant_message, including its persisted citations, is authoritative.
export async function readReply(body, handlers = {}) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let receivedAnswer = false;
  let finished = false;

  function dispatch(raw) {
    const { name, data } = frameData(raw);
    switch (name) {
      case 'user_message':
        handlers.onUserMessage?.(JSON.parse(data));
        break;
      case 'token':
        if (!receivedAnswer) handlers.onToken?.(tokenText(data));
        break;
      case 'assistant_message':
        handlers.onAssistantMessage?.(JSON.parse(data));
        receivedAnswer = true;
        break;
      case 'done':
        if (!receivedAnswer) throw new Error('The stream ended without a saved response.');
        handlers.onDone?.(data);
        finished = true;
        break;
      case 'error':
        throw new Error('The server interrupted the response.');
      default:
        if (data) handlers.onMessage?.(data);
    }
  }

  try {
    while (!finished) {
      const { done, value } = await reader.read();
      // Normalize after concatenation: CR and LF may arrive in different reads.
      buffer = (buffer + decoder.decode(value, { stream: !done })).replace(/\r\n/g, '\n');
      let next;
      while (!finished && (next = buffer.indexOf('\n\n')) !== -1) {
        dispatch(buffer.slice(0, next));
        buffer = buffer.slice(next + 2);
      }
      if (done) {
        if (!finished && buffer.trim()) dispatch(buffer);
        if (!receivedAnswer) throw new Error('Connection lost before the response was saved.');
        break;
      }
    }
  } finally {
    // Release the network stream on explicit completion, abort, or parse failure.
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export const chatApi = {
  createSession: (repositoryId, title = null, signal) =>
    http.post('/api/chat/sessions', { repositoryId, title }, { signal }),

  listSessions: (repositoryId, signal) =>
    http.get('/api/chat/sessions?repositoryId=' + encodeURIComponent(repositoryId), { signal }),

  getMessages: (sessionId, signal) => http.get('/api/chat/sessions/' + sessionId, { signal }),

  async streamMessage(sessionId, content, handlers = {}, signal) {
    const res = await fetch(BASE_URL + '/api/chat/sessions/' + sessionId + '/messages', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ content }),
      signal,
    });

    if (res.status === 401) window.dispatchEvent(new Event('auth:unauthorized'));
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new ApiError(res.status, data?.message || res.statusText, data);
    }
    if (!res.body) throw new Error('This browser does not support streaming responses.');
    await readReply(res.body, handlers);
  },
};
