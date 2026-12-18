export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
}

export function truncate(str, n = 90) {
  if (!str) return '';
  return str.length > n ? `${str.slice(0, n)}…` : str;
}

export function initialOf(name) {
  if (!name) return '?';
  return name.trim().charAt(0).toUpperCase();
}
