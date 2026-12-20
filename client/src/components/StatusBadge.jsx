export default function StatusBadge({ monitor }) {
  let kind = 'pending';
  let label = 'Waiting for first check';
  if (!monitor.isActive) { kind = 'paused'; label = 'Paused'; }
  else if (monitor.lastStatus === 'up') { kind = 'up'; label = 'Operational'; }
  else if (monitor.lastStatus === 'down') { kind = 'down'; label = 'Down'; }
  return <span className={`badge ${kind}`}>{label}</span>;
}
