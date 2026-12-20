// A strip of the most recent checks: bar height shows response time, red bars are failed checks.
export default function Heartbeat({ checks = [], length = 30 }) {
  const maxMs = Math.max(300, ...checks.map((c) => c.ms || 0));
  const empty = Array.from({ length: Math.max(0, length - checks.length) });
  return (
    <div className="heartbeat" role="img" aria-label={`Last ${checks.length} checks`}>
      {empty.map((_, i) => <span key={`e${i}`} className="tick none" style={{ height: '18%' }} />)}
      {checks.map((c, i) => (
        <span
          key={i}
          className={`tick ${c.isUp ? 'up' : 'down'}`}
          style={{ height: c.isUp ? `${Math.max(22, Math.round(((c.ms || 0) / maxMs) * 100))}%` : '100%' }}
          title={`${new Date(c.at).toLocaleTimeString()} - ${c.isUp ? `${c.ms} ms` : 'Down'}`}
        />
      ))}
    </div>
  );
}
