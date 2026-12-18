import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, ChevronRight, Menu, PanelLeft, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeButton } from '../context/Theme';
import { useToast } from '../components/Toast';
import { RepoSidebar } from '../features/RepoSidebar';
import { RepoDetail } from '../features/RepoDetail';
import { Pipeline, PipelineDialog } from '../features/Pipeline';
import { RepositoryGrid, initialFilters } from '../features/RepositoryGrid';
import { useRepositories } from '../features/useRepositories';
import { sortRepos } from '../utils/repos';
import { CommandMenu, Shortcuts, modifier } from '../features/CommandMenu';
import '../styles/workspace.css';

function usePreference(key, fallback) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dp:' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  });
  function update(next) {
    set(next);
    try {
      localStorage.setItem('dp:' + key, JSON.stringify(next));
    } catch {
      /* optional */
    }
  }
  return [value, update];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const data = useRepositories();
  return <Workspace key={user.id} userId={user.id} {...data} />;
}

export function Workspace({ userId, repos, loading, refreshing, refresh, error, starting, index }) {
  const toast = useToast();
  const [params, navigate] = useSearchParams();
  const [chatCollapsed, setChatCollapsed] = usePreference('chat-collapsed', true);
  const [focusMode, setFocusMode] = useState(false);
  const [collapsed, collapse] = usePreference('collapsed', false);
  const [pins, savePins] = usePreference('pins:' + userId, []);
  const [layout, changeLayout] = usePreference('layout', 'Grid');
  const [filters, update] = useState(initialFilters);
  const [mobile, setMobile] = useState(false);
  const [modal, setModal] = useState(null);
  const [phase, setPhase] = useState('idle');
  const search = useRef();
  const scroll = useRef();
  const current = params.get('repo');
  const pinnedView = params.get('view') === 'pinned';
  const sorted = useMemo(() => sortRepos(repos, pins), [repos, pins]);
  const selected = repos.find((r) => r.id === current);
  const chatting = selected?.indexStatus === 'READY';
  const compact = chatting ? chatCollapsed : collapsed;
  const focus = chatting && focusMode;
  const toggleFocus = () => setFocusMode((value) => !value);
  const shown = pinnedView ? sorted.filter((r) => pins.includes(r.id)) : sorted;
  const view = current ? 'repo' : pinnedView ? 'pinned' : 'all';
  const title = pinnedView ? 'Pinned' : 'Repositories';

  function go(id) {
    setMobile(false);
    setFocusMode(false);
    if (!id || id === 'pinned') {
      if (pinnedView !== (id === 'pinned')) update(initialFilters);
      navigate(id ? { view: id } : {});
      requestAnimationFrame(() => {
        if (scroll.current) scroll.current.scrollTop = 0;
      });
    } else navigate(pinnedView ? { view: 'pinned', repo: id } : { repo: id });
  }
  function togglePin(repo) {
    const pinned = pins.includes(repo.id);
    savePins(pinned ? pins.filter((id) => id !== repo.id) : [...pins, repo.id]);
    toast.success(repo.name + (pinned ? ' unpinned.' : ' pinned.'));
  }
  function toggleNav() {
    if (focus) setFocusMode(false);
    if (matchMedia('(max-width: 860px)').matches) setMobile(!mobile);
    else if (chatting) setChatCollapsed(!chatCollapsed);
    else collapse(!collapsed);
  }
  function open(key) {
    setMobile(false);
    setModal(key);
  }
  const close = () => setModal(null);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)');
    const reset = () => setMobile(false);
    media.addEventListener('change', reset);
    return () => media.removeEventListener('change', reset);
  }, []);
  useEffect(() => {
    document.title = (selected?.fullName || title) + ' · DevPilot';
    return () => {
      document.title = 'DevPilot · Code workspace';
    };
  }, [selected?.fullName, title]);

  useEffect(() => {
    function key(e) {
      if (e.isComposing || e.defaultPrevented || e.repeat) return;
      if (e.key === 'Escape' && mobile) {
        setMobile(false);
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      const command = mod && e.key.toLowerCase() === 'k';
      if (document.querySelector('dialog[open]')) {
        if (command && modal === 'commands') {
          e.preventDefault();
          close();
        }
        return;
      }
      if (command) {
        e.preventDefault();
        open('commands');
        return;
      }
      if (e.key === 'Escape' && focus && phase === 'idle') {
        setFocusMode(false);
        return;
      }
      if (chatting && mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFocus();
        return;
      }
      if (e.target.closest('input,textarea,select,[contenteditable=true]')) return;
      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleNav();
      }
      if (mod || e.altKey) return;
      if (e.key === '?') {
        e.preventDefault();
        open('keys');
      }
      if (e.key === '/') {
        e.preventDefault();
        if (current) go();
        setMobile(false);
        requestAnimationFrame(() => search.current?.focus());
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <div
      className={
        'shell' +
        (compact ? ' collapsed' : '') +
        (focus ? ' focused' : '') +
        (chatting ? ' chatting' : '')
      }
    >
      {!focus && (
        <RepoSidebar
          {...{ view, current, go, open, mobile }}
          collapsed={compact}
          repos={sorted}
          close={() => setMobile(false)}
        />
      )}
      <main className="workspace" inert={mobile ? '' : undefined}>
        {!chatting && (
          <div className="topbar">
            <button
              className="icon-btn"
              title="Toggle sidebar"
              aria-label="Toggle sidebar"
              onClick={toggleNav}
            >
              <PanelLeft size={18} />
              <Menu size={19} />
            </button>
            <div className="crumbs">
              <span>Workspace</span>
              <ChevronRight size={14} />
              <button onClick={() => go(pinnedView ? 'pinned' : null)}>{title}</button>
              {selected && (
                <>
                  <ChevronRight size={14} />
                  <strong>{selected.fullName}</strong>
                </>
              )}
            </div>
            <button
              className="launcher"
              aria-label="Open command palette"
              onClick={() => open('commands')}
            >
              <Search size={15} />
              <span>Quick search</span>
              <kbd>{modifier} K</kbd>
            </button>
            <ThemeButton />
          </div>
        )}
        {error && (
          <div role="alert" className="warning">
            <AlertTriangle size={17} />
            {error}
            <button className="btn" onClick={refresh} disabled={refreshing}>
              Retry
            </button>
          </div>
        )}
        {selected ? (
          <RepoDetail
            key={selected.id}
            repo={selected}
            onPhase={setPhase}
            chatTools={{ toggleNav, focus, toggleFocus, open }}
            pipeline={() => open('pipeline')}
            index={index}
            starting={starting.includes(selected.id)}
            back={() => go(pinnedView ? 'pinned' : null)}
          />
        ) : current && !loading && !error ? (
          <section className="empty">
            <h2>Repository unavailable</h2>
            <p>Check that your GitHub account still has access.</p>
            <button className="btn" onClick={() => go()}>
              Back to repositories
            </button>
          </section>
        ) : (
          <div className="workspace-scroll" ref={scroll}>
            <div className="dashboard">
              <header className="welcome">
                <div>
                  <h1>
                    {title}
                    {!loading && <span>{shown.length}</span>}
                  </h1>
                  <p>
                    {pinnedView
                      ? 'Your shortcuts on this device.'
                      : 'Index a repository or chat with your codebase.'}
                  </p>
                </div>
                <button
                  className="btn primary"
                  disabled={loading || refreshing || starting.length > 0}
                  onClick={refresh}
                  aria-label="Sync repositories from GitHub"
                >
                  <RefreshCw className={refreshing ? 'spin' : ''} size={15} />
                  {refreshing ? (
                    'Syncing…'
                  ) : (
                    <>
                      Sync<span> GitHub</span>
                    </>
                  )}
                </button>
              </header>
              {!pinnedView && <Pipeline />}
              <RepositoryGrid
                {...{ go, pins, togglePin, loading, pinnedView, filters, update, layout, changeLayout }}
                repos={shown}
                searchRef={search}
              />
            </div>
          </div>
        )}
      </main>
      {modal === 'commands' && (
        <CommandMenu
          {...{ close, go, refresh, toggleNav, open }}
          repos={sorted}
          busy={loading || refreshing || starting.length > 0}
        />
      )}
      {modal === 'keys' && <Shortcuts close={close} />}
      {modal === 'pipeline' && <PipelineDialog {...{ close, phase }} repo={selected} />}
    </div>
  );
}
