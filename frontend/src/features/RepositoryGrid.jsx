import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  LockKeyhole,
  Pin,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
  Inbox,
} from 'lucide-react';
import { IndexBadge, RepoMeta } from './RepoSidebar';
import { states, filterRepos, progress } from '../utils/repos';
import { Dialog, DialogTitle } from '../components/Dialog';

const colors = ['#d4af37', '#bdb76b', '#ce8946', '#a59a4c', '#e5b16a', '#c69635'];
function Folder({ repo }) {
  const hue = [...repo.name].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length;
  return (
    <svg
      className="folder"
      width="39"
      height="36"
      viewBox="0 0 42 36"
      fill="none"
      aria-hidden="true"
      style={{ color: colors[hue] }}
    >
      <path fill="currentColor" d="M2 7Q2 3 6 3H15L20 8H35Q39 8 39 12V28H2Z" />
      <rect x="6" y="10" width="29" height="17" rx="2" fill="#fdfbd4" opacity=".8" />
      <path
        fill="currentColor"
        stroke="currentColor"
        d="M2 15Q2 13 5 13H38Q40 13 40 16L38 30Q38 33 34 33H8Q4 33 4 30Z"
      />
      <path
        fill="#fdfbd4"
        opacity=".2"
        d="M2 15Q2 13 5 13H38Q40 13 40 16L38 30Q38 33 34 33H8Q4 33 4 30Z"
      />
      <path
        d="m17 20-3 3 3 3m8-6 3 3-3 3m-3-7-2 8"
        stroke="#342710"
        strokeOpacity=".76"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function IndexProgress({ repo }) {
  const pct = progress(repo);
  return <progress aria-label={'Indexing ' + repo.name} value={pct ?? undefined} max="100" />;
}

function RepoCard({ repo, go, togglePin, pinned, position }) {
  const action = repo.indexStatus === 'READY' ? 'Open chat' : 'View repository';
  const pinLabel = (pinned ? 'Unpin ' : 'Pin ') + repo.name;
  return (
    <article className="repo-card" style={{ '--delay': Math.min(position, 9) * 32 + 'ms' }}>
      <div className="card-tools">
        <Folder repo={repo} />
        <IndexBadge repo={repo} />
        <button
          className={'icon-btn pin' + (pinned ? ' pinned' : '')}
          aria-pressed={pinned}
          title={pinLabel}
          aria-label={pinLabel}
          onClick={() => togglePin(repo)}
        >
          <Pin size={15} fill={pinned ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="card-info">
        <h3>
          <button
            title={repo.fullName}
            onClick={() => go(repo.id)}
            aria-label={action + ' for ' + repo.fullName}
          >
            {repo.name}
          </button>
          {repo.isPrivate && <LockKeyhole size={13} aria-label="Private" />}
        </h3>
        <p title={repo.description || repo.fullName}>{repo.description || repo.fullName}</p>
      </div>
      <div className="card-bottom">
        <RepoMeta repo={repo} />
        <ArrowUpRight size={17} />
      </div>
      {repo.indexStatus === 'INDEXING' && <IndexProgress repo={repo} />}
    </article>
  );
}

export const initialFilters = { query: '', status: '', language: '', visibility: '' };

function Filters({ repos, filters, update, close }) {
  const [draft, setDraft] = useState(filters);
  const langs = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort();
  const options = [
    ['status', 'Index status', Object.entries(states)],
    ['language', 'Language', langs.map((l) => [l, l])],
    [
      'visibility',
      'Visibility',
      [
        ['private', 'Private'],
        ['public', 'Public'],
      ],
    ],
  ];
  return (
    <Dialog close={close} label="Filter repositories" className="filters-dialog">
      <DialogTitle close={close}>Filter repositories</DialogTitle>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update(draft);
          close();
        }}
      >
        {options.map(([key, label, values]) => (
          <label key={key}>
            {label}
            <select
              aria-label={label}
              value={draft[key]}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            >
              <option value="">All</option>
              {values.map(([val, text]) => (
                <option key={val} value={val}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        ))}
        <footer>
          <button
            type="button"
            className="subtle"
            onClick={() => setDraft({ ...initialFilters, query: filters.query })}
          >
            Reset filters
          </button>
          <button className="btn primary">
            <Check size={16} />
            Show results ({filterRepos(repos, draft).length})
          </button>
        </footer>
      </form>
    </Dialog>
  );
}

export function RepositoryGrid({
  repos,
  go,
  pins,
  togglePin,
  loading,
  pinnedView,
  filters,
  update,
  searchRef,
  layout,
  changeLayout,
}) {
  const [showFilters, show] = useState(false);
  const visible = filterRepos(repos, filters);
  const enabled = ['status', 'language', 'visibility'].filter((k) => filters[k]);
  return (
    <>
      <div className="tools">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            ref={searchRef}
            placeholder="Search repositories…"
            aria-label="Search repositories"
            value={filters.query}
            onChange={(e) => update({ ...filters, query: e.target.value })}
          />
          {!filters.query && <kbd>/</kbd>}
        </div>
        <button className="btn filter" onClick={() => show(true)} aria-label="Filter repositories">
          <SlidersHorizontal size={16} />
          <span>Filters</span>
          {enabled.length > 0 && <b>{enabled.length}</b>}
          <ChevronDown size={14} />
        </button>
        <div className="segmented">
          {[
            [LayoutGrid, 'Grid'],
            [List, 'List'],
          ].map(([Icon, label]) => (
            <button
              key={label}
              aria-label={label + ' view'}
              title={label + ' view'}
              aria-pressed={layout === label}
              onClick={() => changeLayout(label)}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
      {showFilters && (
        <Filters repos={repos} filters={filters} update={update} close={() => show(false)} />
      )}
      {enabled.length > 0 && (
        <div className="active-filters">
          {enabled.map((key) => (
            <button key={key} onClick={() => update({ ...filters, [key]: '' })}>
              {key === 'status' ? states[filters[key]] : filters[key]} <X size={13} />
            </button>
          ))}
          <span>{visible.length} results</span>
        </div>
      )}
      <div className={'repo-grid' + (layout === 'List' ? ' rows' : '')} aria-busy={loading}>
        {loading
          ? Array.from({ length: 6 }, (_, i) => <div className="skeleton card-skel" key={i} />)
          : visible.map((repo, i) => (
              <RepoCard
                key={repo.id}
                repo={repo}
                go={go}
                togglePin={togglePin}
                pinned={pins.includes(repo.id)}
                position={i}
              />
            ))}
      </div>
      {!loading && !visible.length && (
        <section className="empty" role="status">
          {repos.length ? (
            <>
              <SearchX />
              <h3>No matches</h3>
              <p>Try another search or remove a filter.</p>
              <button className="btn" onClick={() => update(initialFilters)}>
                Clear search and filters
              </button>
            </>
          ) : pinnedView ? (
            <>
              <Pin />
              <h3>No pinned repositories</h3>
              <p>Pin a repository to keep it close at hand.</p>
              <button className="btn" onClick={() => go()}>
                Browse repositories
              </button>
            </>
          ) : (
            <>
              <Inbox />
              <h3>No repositories to show</h3>
              <p>Check your GitHub access and sync again.</p>
            </>
          )}
        </section>
      )}
    </>
  );
}
