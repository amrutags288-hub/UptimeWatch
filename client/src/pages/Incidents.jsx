import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import Pagination from '../components/Pagination.jsx';
import { fmtDateTime, fmtDuration } from '../format';

export default function Incidents() {
  const [monitors, setMonitors] = useState([]);
  const [filters, setFilters] = useState({ status: '', monitor: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/monitors').then((res) => setMonitors(res.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = { page, limit: 10, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
    api.get('/incidents', { params })
      .then((res) => { setResult(res.data); setError(''); })
      .catch((err) => setError(errorMessage(err)));
  }, [page, filters]);

  const setFilter = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Incidents</h1>
          <p className="muted">An incident opens when a check fails and closes when the website responds correctly again.</p>
        </div>
      </header>
      {error && <p className="alert">{error}</p>}

      <div className="filters">
        <label>Status
          <select value={filters.status} onChange={setFilter('status')}>
            <option value="">All</option><option value="open">Open</option><option value="resolved">Resolved</option>
          </select>
        </label>
        <label>Website
          <select value={filters.monitor} onChange={setFilter('monitor')}>
            <option value="">All websites</option>
            {monitors.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
        </label>
        <label>From<input type="date" value={filters.from} onChange={setFilter('from')} /></label>
        <label>To<input type="date" value={filters.to} onChange={setFilter('to')} /></label>
        <button className="btn small" onClick={() => { setPage(1); setFilters({ status: '', monitor: '', from: '', to: '' }); }}>Clear filters</button>
      </div>

      {!result ? <p className="center-note">Loading incidents...</p> : result.data.length === 0 ? (
        <p className="muted">No incidents match these filters.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Website</th><th>Status</th><th>Started</th><th>Resolved</th><th>Downtime</th><th>Reason</th></tr></thead>
            <tbody>
              {result.data.map((i) => (
                <tr key={i._id}>
                  <td>{i.monitor ? <Link to={`/monitors/${i.monitor._id}`}>{i.monitor.name}</Link> : 'Deleted monitor'}</td>
                  <td><span className={`badge ${i.status === 'open' ? 'down' : 'up'}`}>{i.status === 'open' ? 'Open' : 'Resolved'}</span></td>
                  <td>{fmtDateTime(i.startedAt)}</td>
                  <td>{fmtDateTime(i.resolvedAt)}</td>
                  <td>{fmtDuration(i.durationSeconds)}</td>
                  <td className="muted">{i.reason || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && <Pagination page={result.page} pages={result.pages} total={result.total} onChange={setPage} />}
    </>
  );
}
