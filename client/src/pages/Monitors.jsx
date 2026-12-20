import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import MonitorForm from '../components/MonitorForm.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { fmtPct, timeAgo } from '../format';

export default function Monitors() {
  const [monitors, setMonitors] = useState(null);
  const [limit, setLimit] = useState(10);
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/monitors');
      setMonitors(res.data.data);
      setLimit(res.data.limit);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(id, fn) {
    setBusyId(id);
    setError('');
    try { await fn(); await load(); } catch (err) { setError(errorMessage(err)); }
    setBusyId(null);
  }
  const togglePause = (m) => act(m._id, () => api.put(`/monitors/${m._id}`, { isActive: !m.isActive }));
  const checkNow = (m) => act(m._id, () => api.post(`/monitors/${m._id}/check-now`));
  const remove = (m) => {
    if (window.confirm(`Delete "${m.name}"? Its check history and incidents will be deleted too.`)) {
      act(m._id, () => api.delete(`/monitors/${m._id}`));
    }
  };

  if (!monitors) return error ? <p className="alert">{error}</p> : <p className="center-note">Loading monitors...</p>;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Monitors</h1>
          <p className="muted">{monitors.length} of {limit} used</p>
        </div>
        <button className="btn primary" onClick={() => setEditing(null)} disabled={monitors.length >= limit}>Add monitor</button>
      </header>
      {error && <p className="alert" role="alert">{error}</p>}

      {monitors.length === 0 ? (
        <div className="empty">
          <p>Add a website or API URL and UptimeWatch will start checking it right away.</p>
          <button className="btn primary" onClick={() => setEditing(null)}>Add your first monitor</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Status</th><th>Interval</th><th>Uptime 24 h</th><th>Last check</th><th /></tr></thead>
            <tbody>
              {monitors.map((m) => (
                <tr key={m._id}>
                  <td><Link to={`/monitors/${m._id}`}><strong>{m.name}</strong></Link><div className="url">{m.url}</div></td>
                  <td><StatusBadge monitor={m} /></td>
                  <td>{m.intervalMinutes} min</td>
                  <td>{fmtPct(m.uptime24h)}</td>
                  <td>{timeAgo(m.lastCheckedAt)}</td>
                  <td className="actions">
                    <button className="btn small" disabled={busyId === m._id || !m.isActive} onClick={() => checkNow(m)}>Check now</button>
                    <button className="btn small" disabled={busyId === m._id} onClick={() => togglePause(m)}>{m.isActive ? 'Pause' : 'Resume'}</button>
                    <button className="btn small" onClick={() => setEditing(m)}>Edit</button>
                    <button className="btn small danger" disabled={busyId === m._id} onClick={() => remove(m)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== undefined && (
        <MonitorForm monitor={editing} onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); load(); }} />
      )}
    </>
  );
}
