import { useRef, useState } from 'react';
import {
  Check,
  History,
  MessageSquare,
  Plus,
  Search,
  X,
  ArrowLeft,
  PanelLeft,
  Maximize2,
  Minimize2,
  Workflow,
  Menu,
  ChevronDown,
  Github,
} from 'lucide-react';
import { ThemeButton } from '../context/Theme';
import { Dialog, DialogTitle } from '../components/Dialog';
import { IndexBadge, RepoMeta } from './RepoSidebar';
import { formatDate, formatDateTime } from '../utils/format';

export function SessionList({ repo, tools, sessions, activeId, onSelect, disabled }) {
  const { focus, toggleFocus, toggleNav, open, back } = tools;
  const [info, setInfo] = useState(false);
  const focusLabel = focus ? 'Exit focus mode' : 'Focus mode';
  const dialog = useRef(null);
  const search = useRef(null);
  const [query, setQuery] = useState('');
  const active = sessions.find((s) => s.id === activeId);
  const filtered = sessions.filter((s) => s.title.toLowerCase().includes(query.trim().toLowerCase()));

  function openHistory() {
    dialog.current.showModal();
    search.current.focus();
  }

  return (
    <header className="dp-sessions">
      {!focus && (
        <>
          <button
            className="icon-btn dp-nav"
            onClick={toggleNav}
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            <PanelLeft size={17} />
            <Menu size={18} />
          </button>
          <button
            className="icon-btn dp-back"
            onClick={back}
            title="Back to repositories"
            aria-label="Back to repositories"
          >
            <ArrowLeft size={17} />
          </button>
          <h1>
            <button
              className="dp-info"
              title={repo.fullName}
              onClick={() => setInfo(true)}
              aria-label={'Repository details for ' + repo.fullName}
            >
              <span>{repo.name}</span>
              <ChevronDown size={14} />
            </button>
          </h1>
          <button
            className="icon-btn dp-extra"
            onClick={() => open('commands')}
            aria-label="Open command palette"
            title="Quick search (Ctrl K)"
          >
            <Search size={17} />
          </button>
          <button
            className="icon-btn dp-extra"
            onClick={() => open('pipeline')}
            title="Show RAG pipeline"
            aria-label="Show RAG pipeline"
          >
            <Workflow size={17} />
          </button>
          <div className="dp-extra">
            <ThemeButton />
          </div>
        </>
      )}
      <button
        type="button"
        className="icon-btn dp-history"
        disabled={disabled || !sessions.length}
        aria-haspopup="dialog"
        aria-label={'Chat history, ' + (active?.title || 'new conversation')}
        onClick={openHistory}
        title={active ? 'Chat history · ' + active.title : 'Chat history'}
      >
        <History size={18} />
      </button>
      <button
        className="icon-btn"
        onClick={toggleFocus}
        title={focusLabel + ' (Ctrl Shift F)'}
        aria-label={focusLabel}
      >
        {focus ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
      </button>
      <button
        className="btn dp-new"
        type="button"
        aria-label="New chat"
        title="New chat"
        disabled={disabled}
        onClick={() => onSelect(null)}
      >
        <Plus size={16} />
        <span>New chat</span>
      </button>
      {info && (
        <Dialog label="Repository details" close={() => setInfo(false)}>
          <DialogTitle close={() => setInfo(false)}>{repo.fullName}</DialogTitle>
          <div className="dp-info-meta">
            <IndexBadge repo={repo} />
            <RepoMeta repo={repo} />
            <ThemeButton />
          </div>
          {repo.description && <p>{repo.description}</p>}
          <p>
            {repo.filesProcessed} files processed · {repo.chunkCount} chunks
            {repo.indexedAt && ' · Indexed ' + formatDate(repo.indexedAt)}
          </p>
          <footer>
            <button
              className="btn"
              onClick={() => {
                setInfo(false);
                open('pipeline');
              }}
            >
              <Workflow size={16} /> Pipeline
            </button>
            {repo.htmlUrl?.startsWith('https://github.com/') && (
              <a className="btn" target="_blank" rel="noreferrer" href={repo.htmlUrl}>
                <Github size={16} /> GitHub
              </a>
            )}
          </footer>
        </Dialog>
      )}
      <dialog
        className="dp-history-dialog"
        ref={dialog}
        aria-labelledby="dp-history-title"
        onClose={() => setQuery('')}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}
      >
        <div className="dp-history-inner">
          <div className="dp-history-heading">
            <h2 id="dp-history-title">Chat history</h2>
            <button
              aria-label="Close history"
              className="icon-btn"
              type="button"
              onClick={() => dialog.current.close()}
            >
              <X size={18} />
            </button>
          </div>
          <label>
            <Search size={16} />
            <input
              ref={search}
              type="search"
              aria-label="Search by chat title"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a conversation…"
            />
          </label>
          <div className="dp-history-list">
            {!filtered.length && <p>No matching conversations.</p>}
            {filtered.map((session) => (
              <button
                type="button"
                key={session.id}
                aria-current={session.id === activeId}
                title={session.title}
                onClick={() => {
                  dialog.current.close();
                  onSelect(session.id);
                }}
              >
                <MessageSquare size={16} />
                <span>
                  <strong>{session.title}</strong>
                  <time dateTime={session.createdAt}>{formatDateTime(session.createdAt)}</time>
                </span>
                {session.id === activeId && <Check size={16} />}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </header>
  );
}
