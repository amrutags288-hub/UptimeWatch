export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

export const fmtPct = (n) => (n == null ? 'No data' : `${Number(n).toFixed(n === 100 ? 0 : 2)}%`);
export const fmtMs = (n) => (n == null ? '-' : `${n} ms`);

export function fmtDuration(seconds) {
  if (seconds == null) return 'Ongoing';
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function timeAgo(d) {
  if (!d) return 'Not checked yet';
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
