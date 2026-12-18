import { lazy, Suspense, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  LockKeyhole,
  Workflow,
  Layers,
  LoaderCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { IndexBadge, RepoMeta } from './RepoSidebar';
import { IndexProgress } from './RepositoryGrid';
import { Pipeline } from './Pipeline';
import { Dialog, DialogTitle } from '../components/Dialog';

const ChatPanel = lazy(() => import('./ChatPanel').then((module) => ({ default: module.ChatPanel })));

function IndexView({ repo, index, starting }) {
  const [confirm, setConfirm] = useState(false);
  const failed = repo.indexStatus === 'FAILED';
  const running = repo.indexStatus === 'INDEXING';
  return (
    <div className="index-view">
      <div>
        <div className="index-icon">
          {running || starting ? (
            <LoaderCircle className="spin" />
          ) : failed ? (
            <AlertTriangle />
          ) : (
            <Layers />
          )}
        </div>
        <h2>
          {running ? 'Indexing in progress' : failed ? 'Indexing failed' : 'Index this repository'}
        </h2>
        {running ? (
          <>
            <p>
              {repo.filesTotal
                ? repo.filesProcessed +
                  ' of ' +
                  repo.filesTotal +
                  ' files processed · ' +
                  repo.chunkCount +
                  ' chunks'
                : 'Preparing the repository file list…'}
            </p>
            <IndexProgress repo={repo} />
          </>
        ) : (
          <>
            <p>
              {failed
                ? 'Check access to this repository and your embedding service before retrying.'
                : 'Build a searchable index of your code to start asking questions.'}
            </p>
            {failed && repo.errorMessage && (
              <details>
                <summary>Error details</summary>
                <p>{repo.errorMessage}</p>
              </details>
            )}
            <button
              className="btn primary"
              disabled={starting}
              onClick={() => (failed ? setConfirm(true) : index(repo))}
            >
              {failed ? <RefreshCw size={16} /> : <Layers size={16} />}
              {starting ? 'Starting…' : failed ? 'Retry indexing' : 'Index repository'}
            </button>
          </>
        )}
        <Pipeline />
        {confirm && (
          <Dialog label="Retry indexing" close={() => setConfirm(false)}>
            <DialogTitle close={() => setConfirm(false)}>Retry indexing?</DialogTitle>
            <p>
              This will replace the existing vectors for {repo.fullName} and start a new indexing job.
            </p>
            <footer>
              <button className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  setConfirm(false);
                  index(repo);
                }}
              >
                Retry indexing
              </button>
            </footer>
          </Dialog>
        )}
      </div>
    </div>
  );
}

export function RepoDetail({ repo, back, index, starting, pipeline, onPhase, chatTools }) {
  return (
    <section className="repo-detail">
      {repo.indexStatus !== 'READY' && (
        <header className="repo-heading">
          <button className="icon-btn" onClick={back} aria-label="Back to repositories">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 title={repo.fullName}>
              {repo.name}
              {repo.isPrivate && <LockKeyhole size={13} />}
            </h1>
            <RepoMeta repo={repo} />
          </div>
          <IndexBadge repo={repo} />
          <button
            className="btn"
            onClick={pipeline}
            title="Show RAG pipeline"
            aria-label="Show RAG pipeline"
          >
            <Workflow size={16} />
            <span>Pipeline</span>
          </button>
          {repo.htmlUrl?.startsWith('https://github.com/') && (
            <a
              className="icon-btn"
              href={repo.htmlUrl}
              target="_blank"
              rel="noreferrer"
              title="View on GitHub"
              aria-label="View on GitHub"
            >
              <ExternalLink size={17} />
            </a>
          )}
        </header>
      )}
      {repo.indexStatus === 'READY' ? (
        <Suspense
          fallback={
            <div className="skeleton chat-placeholder" role="status" aria-label="Loading chat" />
          }
        >
          <ChatPanel repo={repo} onPhase={onPhase} tools={{ ...chatTools, back }} />
        </Suspense>
      ) : (
        <IndexView repo={repo} index={index} starting={starting} />
      )}
    </section>
  );
}
