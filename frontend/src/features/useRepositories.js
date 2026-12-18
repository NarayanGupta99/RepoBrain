import { useCallback, useEffect, useRef, useState } from 'react';
import { reposApi } from '../api/repos';
import { useToast } from '../components/Toast';

export function useRepositories() {
  const toast = useToast();
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(new Set());
  const [starting, setStarting] = useState([]);
  const request = useRef(null);
  const latest = useRef([]);

  const load = useCallback(
    async (mode) => {
      if (mode === 'poll' && request.current) return;
      request.current?.abort();
      const current = new AbortController();
      request.current = current;
      const { signal } = current;
      if (mode === 'manual') setRefreshing(true);
      try {
        let list;
        try {
          list = await reposApi.list(mode !== 'poll', signal);
        } catch (e) {
          if (mode !== 'initial' || signal.aborted || e.status === 401) throw e;
          list = await reposApi.list(false, signal);
          if (!signal.aborted) toast.error('GitHub sync failed. Showing saved repositories.');
        }
        if (signal.aborted) return;
        if (!Array.isArray(list)) throw new Error('Invalid repository list');
        // Keep the last GitHub membership when polling the local store.
        if (mode === 'poll') {
          const byId = new Map(list.map((r) => [r.id, r]));
          list = latest.current.map((r) => byId.get(r.id) ?? r);
        }
        for (const r of latest.current.filter((r) => r.indexStatus === 'INDEXING')) {
          const updated = list.find((next) => next.id === r.id);
          if (updated?.indexStatus === 'READY') toast.success(r.name + ' is ready for chat.');
          if (updated?.indexStatus === 'FAILED') toast.error('Indexing failed for ' + r.name);
        }
        latest.current = list;
        setRepos(list);
        setError('');
        if (mode === 'manual') toast.success('Repositories synced with GitHub.');
      } catch {
        if (!signal.aborted)
          setError(
            mode === 'poll'
              ? 'Progress updates interrupted. Retrying automatically…'
              : 'Unable to sync repositories. Check your connection or GitHub access.',
          );
      } finally {
        if (request.current === current) {
          request.current = null;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [toast],
  );

  useEffect(() => {
    load('initial');
    return () => request.current?.abort();
  }, [load]);

  const indexing = repos.some((r) => r.indexStatus === 'INDEXING');
  useEffect(() => {
    if (!indexing) return;
    const timer = window.setInterval(() => load('poll'), 2500);
    return () => window.clearInterval(timer);
  }, [indexing, load]);

  async function index(repo) {
    if (pending.current.has(repo.id) || !['PENDING', 'FAILED'].includes(repo.indexStatus)) return;
    pending.current.add(repo.id);
    setStarting([...pending.current]);
    try {
      const updated = await reposApi.index(repo.id);
      // A previously started list request can contain stale progress.
      request.current?.abort();
      latest.current = latest.current.map((r) => (r.id === repo.id ? updated : r));
      setRepos(latest.current);
      toast.info('Indexing started for ' + updated.fullName);
    } catch (e) {
      toast.error('Could not start indexing. ' + (e.message || 'Please try again.'));
      load('poll');
    } finally {
      pending.current.delete(repo.id);
      setStarting([...pending.current]);
    }
  }

  return { repos, loading, refreshing, refresh: () => load('manual'), error, index, starting };
}
