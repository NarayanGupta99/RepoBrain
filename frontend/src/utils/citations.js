function lineNumber(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^[1-9]\d*$/.test(value))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function encodePath(path) {
  const parts = path.split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) return null;
  return parts.map(encodeURIComponent).join('/');
}

function sourceUrl(repo, path, anchor) {
  if (!repo?.htmlUrl || !repo.defaultBranch) return null;
  try {
    const url = new URL(repo.htmlUrl);
    if (url.origin !== 'https://github.com' || url.username || url.password) return null;
    const branch = encodePath(repo.defaultBranch);
    const file = encodePath(path);
    if (!branch || !file) return null;
    return url.origin + url.pathname.replace(/\/+$/, '') + '/blob/' + branch + '/' + file + anchor;
  } catch {
    return null;
  }
}

// File-only citations are expected for chunks indexed without line metadata.
// Preserve distinct ranges, but collapse repeated matches to the same source.
export function getSources(citations, repo) {
  const seen = new Set();
  const sources = [];
  for (const item of Array.isArray(citations) ? citations : []) {
    const path = item?.filePath;
    if (typeof path !== 'string' || !path.trim() || /^(null|undefined)$/i.test(path.trim())) continue;
    const start = lineNumber(item.startLine);
    const end = lineNumber(item.endLine);
    const range = start && end > start;
    const anchor = start ? '#L' + start + (range ? '-L' + end : '') : '';
    const lines = start ? ':' + start + (range ? '–' + end : '') : '';
    const key = JSON.stringify([path, anchor]);
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({ key, path, lines, label: path + lines, href: sourceUrl(repo, path, anchor) });
  }
  return sources;
}
