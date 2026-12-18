import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';
import { chatApi } from '../api/chat';
import { useToast } from '../components/Toast';
import { SessionList } from './SessionList';
import { MessageList, Welcome, Starters } from './MessageList';
import { ChatInput } from './ChatInput';
import '../styles/chat.css';

export function ChatPanel({ repo, onPhase, tools }) {
  return <Conversation key={repo.id} repo={repo} onPhase={onPhase} tools={tools} />;
}

function Conversation({ repo, onPhase, tools }) {
  const toast = useToast();
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [streaming, setStreaming] = useState(false);
  const drafts = useRef(new Map());
  const operation = useRef(null);
  const field = useRef(null);

  const load = useCallback(
    async (id) => {
      operation.current?.abort();
      const request = new AbortController();
      const { signal } = request;
      operation.current = request;
      setLoading(true);
      setLoadError(null);
      try {
        // Undefined requests initial history. Null is a new, unsaved conversation.
        if (id === undefined) {
          const list = await chatApi.listSessions(repo.id, signal);
          if (signal.aborted) return;
          setSessions(list);
          id = list[0]?.id ?? null;
        }
        setActiveId(id);
        setInput(drafts.current.get(id) || '');
        const history = id ? await chatApi.getMessages(id, signal) : [];
        if (!signal.aborted) setMessages(history);
      } catch {
        if (!signal.aborted) setLoadError({ id });
      } finally {
        if (!signal.aborted) {
          setLoading(false);
          operation.current = null;
        }
      }
    },
    [repo.id],
  );

  useEffect(() => {
    load();
    return () => {
      operation.current?.abort();
      operation.current = null;
      onPhase?.('idle');
    };
  }, [load, onPhase]);

  function selectSession(id) {
    if (id !== activeId || loadError) {
      drafts.current.set(activeId, input);
      load(id);
    }
    if (id === null) requestAnimationFrame(() => field.current?.focus());
  }

  const edit = useCallback((question) => {
    setInput((current) => (current ? current + '\n' + question : question));
    field.current?.focus();
  }, []);

  async function send(content) {
    if (operation.current || loading || loadError) return;
    const request = new AbortController();
    operation.current = request;
    const { signal } = request;
    const mine = () => operation.current === request;
    setStreaming(true);
    setInput('');
    drafts.current.delete(activeId);
    field.current.focus();
    onPhase?.('retrieving');

    const tempId = 'pending-' + Date.now();
    const question = { id: tempId, role: 'USER', content };
    const reply = { id: tempId + '-reply', role: 'ASSISTANT', content: '', streaming: true };
    setMessages((list) => [...list, question, reply]);
    function patch(id, changes) {
      if (mine())
        setMessages((list) => list.map((msg) => (msg.id === id ? { ...msg, ...changes } : msg)));
    }

    let sessionId = activeId;
    let text = '';
    let frame;
    let saved = false;
    try {
      if (!sessionId) {
        const title = Array.from(content.replace(/\s+/g, ' ')).slice(0, 80).join('');
        const session = await chatApi.createSession(repo.id, title, signal);
        if (!mine()) return;
        sessionId = session.id;
        setSessions((list) => [session, ...list]);
        setActiveId(sessionId);
      }
      await chatApi.streamMessage(
        sessionId,
        content,
        {
          onUserMessage(message) {
            patch(question.id, message);
            patch(reply.id, { retrieved: true });
            if (mine()) onPhase?.('generating');
          },
          onToken(token) {
            text += token;
            // Avoid parsing Markdown on each individual network token.
            if (!frame)
              frame = requestAnimationFrame(() => {
                frame = null;
                patch(reply.id, { content: text });
              });
          },
          onAssistantMessage(message) {
            saved = true;
            cancelAnimationFrame(frame);
            patch(reply.id, { ...message, streaming: false });
          },
        },
        signal,
      );
    } catch (error) {
      if (!mine() || saved) return;
      if (!sessionId) {
        // Session creation failed. Keep the original draft available to retry.
        setMessages((list) => list.filter((m) => m.id !== question.id && m.id !== reply.id));
        edit(content);
        if (!signal.aborted) toast.error('Couldn’t create the chat. Your draft is ready to resend.');
        return;
      }
      let interruption = 'Response interrupted. Check the connection and try again.';
      if (error.status === 429) interruption = 'Rate limit reached. Wait a moment and try again.';
      if (error.status === 400)
        interruption = 'Check the repository’s indexing status before trying again.';
      if (signal.aborted) interruption = 'Response stopped.';
      patch(reply.id, {
        streaming: false,
        content: text,
        stopped: signal.aborted,
        interruption,
        question: content,
      });
    } finally {
      cancelAnimationFrame(frame);
      if (mine()) {
        operation.current = null;
        setStreaming(false);
        onPhase?.('idle');
      }
    }
  }

  const empty = !loading && !loadError && !messages.length;
  return (
    <section className="dp-chat" aria-label="Repository chat">
      <SessionList
        repo={repo}
        tools={tools}
        sessions={sessions}
        activeId={activeId}
        disabled={loading || streaming}
        onSelect={selectSession}
      />
      <div className={empty ? 'dp-body dp-fresh' : 'dp-body'}>
        {loading ? (
          <div className="dp-chat-loading" role="status">
            <span className="sr-only">Loading conversation</span>
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : loadError ? (
          <div className="dp-chat-error" role="alert">
            <AlertCircle size={24} />
            <strong>Couldn’t load {loadError.id ? 'this conversation' : 'chat history'}</strong>
            <button className="btn" onClick={() => load(loadError.id)}>
              <RotateCw size={15} /> Try again
            </button>
          </div>
        ) : empty ? (
          <Welcome />
        ) : (
          <MessageList messages={messages} repo={repo} onEdit={edit} />
        )}
        <ChatInput
          repo={repo}
          field={field}
          value={input}
          onChange={setInput}
          onSend={send}
          onStop={() => operation.current?.abort()}
          streaming={streaming}
          disabled={loading || Boolean(loadError)}
          empty={empty}
        />
        {empty && <Starters onEdit={edit} />}
      </div>
    </section>
  );
}
