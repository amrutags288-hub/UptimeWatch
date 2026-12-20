import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import Heartbeat from '../components/Heartbeat.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { fmtDateTime, fmtDuration, fmtMs, fmtPct, timeAgo } from '../format';

const REFRESH_MS = 30000;

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  if (!data) return error ? <p className="alert">{error}</p> : <p className="center-note">Loading dashboard...</p>;
  const { summary: s, monitors, recentIncidents } = data;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Refreshes every 30 seconds</p>
        </div>
        <Link to="/monitors" className="btn primary">Manage monitors</Link>
      </header>
      {error && <p className="alert">{error}</p>}

      <section className="stats">
        <div className="stat"><span>Monitors</span><b>{s.total}</b></div>
        <div className="stat good"><span>Operational</span><b>{s.operational}</b></div>
        <div className={`stat ${s.down ? 'bad' : ''}`}><span>Down</span><b>{s.down}</b></div>
        <div className="stat"><span>Uptime, last 24 h</span><b>{fmtPct(s.uptime24h)}</b></div>
        <div className="stat"><span>Avg response, 24 h</span><b>{fmtMs(s.avgResponseMs24h)}</b></div>
      </section>

      <section>
        <h2>Websites</h2>
        {monitors.length === 0 ? (
          <div className="empty">
            <p>You are not monitoring anything yet.</p>
            <Link to="/monitors" className="btn primary">Add your first website</Link>
          </div>
        ) : (
          <div className="monitor-list">
            {monitors.map((m) => (
              <Link to={`/monitors/${m._id}`} key={m._id} className={`monitor-row ${m.isActive ? m.lastStatus : 'paused'}`}>
                <div className="mr-main">
                  <strong>{m.name}</strong>
                  <span className="url">{m.url}</span>
                </div>
                <Heartbeat checks={m.recent} />
                <div className="mr-meta">
                  <StatusBadge monitor={m} />
                  <span>{fmtPct(m.uptime24h)} uptime</span>
                  <span className="muted">{m.isActive ? `${fmtMs(m.lastResponseTimeMs)} · ${timeAgo(m.lastCheckedAt)}` : 'Not checking'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="section-head">
          <h2>Recent incidents</h2>
          <Link to="/incidents">View all incidents</Link>
        </div>
        {recentIncidents.length === 0 ? (
          <p className="muted">No incidents. Everything has been running smoothly.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Website</th><th>Started</th><th>Downtime</th><th>Status</th></tr></thead>
              <tbody>
                {recentIncidents.map((i) => (
                  <tr key={i._id}>
                    <td>{i.monitor?.name || 'Deleted monitor'}</td>
                    <td>{fmtDateTime(i.startedAt)}</td>
                    <td>{fmtDuration(i.durationSeconds)}</td>
                    <td><span className={`badge ${i.status === 'open' ? 'down' : 'up'}`}>{i.status === 'open' ? 'Open' : 'Resolved'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
