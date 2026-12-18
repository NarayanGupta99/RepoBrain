export const states = { READY: 'Ready', INDEXING: 'Indexing', PENDING: 'Not indexed', FAILED: 'Failed' };

export function progress(repo) {
  if (!(repo.filesTotal > 0)) return null;
  return Math.max(0, Math.min(100, Math.floor((100 * repo.filesProcessed) / repo.filesTotal)));
}

export function filterRepos(repos, { query, status, language, visibility }) {
  const search = query.trim().toLowerCase();
  return repos.filter(
    (r) =>
      (!status || r.indexStatus === status) &&
      (!language || r.language === language) &&
      (!visibility || (r.isPrivate ? 'private' : 'public') === visibility) &&
      (!search ||
        [r.name, r.fullName, r.language, r.description].some((v) => v?.toLowerCase().includes(search))),
  );
}

export function sortRepos(repos, pins) {
  const priority = { INDEXING: 0, READY: 1, FAILED: 2, PENDING: 3 };
  return [...repos].sort(
    (a, b) =>
      Number(pins.includes(b.id)) - Number(pins.includes(a.id)) ||
      priority[a.indexStatus] - priority[b.indexStatus] ||
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}
