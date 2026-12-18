import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Boxes,
  ChevronRight,
  GitBranch,
  Github,
  Keyboard,
  LogOut,
  Pin,
  Workflow,
  X,
} from 'lucide-react';
import { Brand, Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { initialOf } from '../utils/format';
import { states, progress } from '../utils/repos';

export function IndexBadge({ repo }) {
  const pct = progress(repo);
  return (
    <span className={'badge ' + repo.indexStatus}>
      <i />
      {states[repo.indexStatus] || 'Unknown'}
      {repo.indexStatus === 'INDEXING' && pct != null && ' ' + pct + '%'}
    </span>
  );
}

export function RepoSidebar({ repos, current, view, go, open, collapsed, mobile, close }) {
  const { user, logout } = useAuth();
  const name = user.displayName || user.githubUsername;
  const [badAvatar, setBadAvatar] = useState(false);
  const ready = repos.filter((r) => r.indexStatus === 'READY');
  useEffect(() => {
    if (mobile) document.querySelector('.side .close-nav')?.focus();
  }, [mobile]);
  return (
    <>
      {mobile && <button className="scrim" aria-label="Dismiss navigation" onClick={close} />}
      <aside className={'side' + (mobile ? ' revealed' : '')} aria-label="Workspace navigation">
        <div className="identity">
          <button onClick={() => go()} aria-label="DevPilot home">
            {collapsed && !mobile ? <Logo /> : <Brand />}
          </button>
          <button className="icon-btn close-nav" aria-label="Close navigation" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <nav>
          <button
            className="nav-item"
            aria-current={view === 'all' ? 'page' : undefined}
            onClick={() => go()}
            title="Repositories"
          >
            <Boxes />
            <span>Repositories</span>
            <small>{repos.length}</small>
          </button>
          <button
            className="nav-item"
            aria-current={view === 'pinned' ? 'page' : undefined}
            onClick={() => go('pinned')}
            title="Pinned"
          >
            <Pin />
            <span>Pinned</span>
          </button>
          <button className="nav-item" onClick={() => open('pipeline')} title="RAG pipeline">
            <Workflow />
            <span>RAG pipeline</span>
            <ArrowUpRight size={14} />
          </button>
        </nav>
        <div className="side-scroll">
          <div className="side-label">Ready to chat</div>
          {ready.length === 0 && <p>Indexed repositories will appear here.</p>}
          {ready.map((r) => (
            <button
              key={r.id}
              className="nav-item ready-link"
              aria-label={'Chat with ' + r.fullName}
              aria-current={current === r.id ? 'page' : undefined}
              title={r.fullName}
              onClick={() => go(r.id)}
            >
              <BookMarked />
              <span>{r.name}</span>
              <ChevronRight size={14} />
            </button>
          ))}
        </div>
        <button className="nav-item shortcuts" title="Keyboard shortcuts" onClick={() => open('keys')}>
          <Keyboard />
          <span>Shortcuts</span>
          <kbd>?</kbd>
        </button>
        <footer>
          <div className="profile">
            {user.avatarUrl && !badAvatar ? (
              <img
                width="33"
                height="33"
                src={user.avatarUrl}
                alt=""
                onError={() => setBadAvatar(true)}
              />
            ) : (
              <b>{initialOf(name)}</b>
            )}
            <div>
              <strong>{name}</strong>
              <span>
                <Github size={12} /> @{user.githubUsername}
              </span>
            </div>
          </div>
          <button className="icon-btn" title="Sign out" aria-label="Sign out" onClick={logout}>
            <LogOut size={16} />
          </button>
        </footer>
      </aside>
    </>
  );
}

export function RepoMeta({ repo }) {
  const languageColors = {
    Java: '#ce8946',
    TypeScript: '#bdb76b',
    JavaScript: '#d4af37',
    Python: '#d7b75d',
    HTML: '#da7844',
    CSS: '#a69251',
    Go: '#938f50',
    Rust: '#b66d37',
    'C++': '#e3a074',
    Ruby: '#c25c46',
  };
  return (
    <div className="meta">
      {repo.language && (
        <span>
          <i style={{ background: languageColors[repo.language] || 'var(--accent)' }} />
          {repo.language}
        </span>
      )}
      {repo.defaultBranch && (
        <span>
          <GitBranch size={13} />
          <span>{repo.defaultBranch}</span>
        </span>
      )}
    </div>
  );
}
