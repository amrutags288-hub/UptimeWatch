import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errorMessage } from '../api';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { fmtDateTime, fmtMs, fmtPct } from '../format';

export default function MonitorDetail() {
  const { id } = useParams();
  const [monitor, setMonitor] = useState(null);
  const [chart, setChart] = useState([]);
  const [history, setHistory] = useState({ data: [], page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ status: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const params = { page, limit: 10, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
      const [m, recent, h] = await Promise.all([
        api.get(`/monitors/${id}`),
        api.get(`/monitors/${id}/checks`, { params: { limit: 40 } }),
        api.get(`/monitors/${id}/checks`, { params }),
      ]);
      setMonitor(m.data);
      setChart([...recent.data.data].reverse().map((c) => ({
        time: new Date(c.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ms: c.isUp ? c.responseTimeMs : null,
      })));
      setHistory(h.data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id, page, filters]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  if (!monitor) return error ? <p className="alert">{error}</p> : <p className="center-note">Loading...</p>;

  return (
    <>
      <Link to="/monitors" className="back">Back to monitors</Link>
      <header className="page-head">
        <div>
          <h1>{monitor.name}</h1>
          <p className="url">{monitor.url}</p>
        </div>
        <StatusBadge monitor={monitor} />
      </header>
      {error && <p className="alert">{error}</p>}

      <section className="stats">
        <div className="stat"><span>Uptime, 24 h</span><b>{fmtPct(monitor.uptime24h)}</b></div>
        <div className="stat"><span>Uptime, 7 days</span><b>{fmtPct(monitor.uptime7d)}</b></div>
        <div className="stat"><span>Avg response, 24 h</span><b>{fmtMs(monitor.avgResponseMs24h)}</b></div>
        <div className="stat"><span>Checked every</span><b>{monitor.intervalMinutes} min</b></div>
      </section>

      <section>
        <h2>Response time, last {chart.length} checks</h2>
        {chart.length === 0 ? (
          <p className="muted">No checks yet. The first result appears within a minute.</p>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chart} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#dfe4ea" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#5b6773' }} minTickGap={32} />
                <YAxis tick={{ fontSize: 12, fill: '#5b6773' }} unit=" ms" width={64} />
                <Tooltip formatter={(v) => [`${v} ms`, 'Response time']} />
                <Line type="monotone" dataKey="ms" stroke="#24407a" strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
            <p className="muted small-note">Gaps in the line are failed checks.</p>
          </div>
        )}
      </section>

      <section>
        <h2>Check history</h2>
        <div className="filters">
          <label>Result
            <select value={filters.status} onChange={setFilter('status')}>
              <option value="">All</option><option value="up">Up</option><option value="down">Down</option>
            </select>
          </label>
          <label>From<input type="date" value={filters.from} onChange={setFilter('from')} /></label>
          <label>To<input type="date" value={filters.to} onChange={setFilter('to')} /></label>
          <button className="btn small" onClick={() => { setPage(1); setFilters({ status: '', from: '', to: '' }); }}>Clear filters</button>
        </div>
        {history.data.length === 0 ? (
          <p className="muted">No checks match these filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Time</th><th>Result</th><th>Status code</th><th>Response time</th><th>Details</th></tr></thead>
              <tbody>
                {history.data.map((c) => (
                  <tr key={c._id}>
                    <td>{fmtDateTime(c.checkedAt)}</td>
                    <td><span className={`badge ${c.isUp ? 'up' : 'down'}`}>{c.isUp ? 'Up' : 'Down'}</span></td>
                    <td>{c.statusCode ?? '-'}</td>
                    <td>{fmtMs(c.responseTimeMs)}</td>
                    <td className="muted">{c.error || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={history.page} pages={history.pages} total={history.total} onChange={setPage} />
      </section>
    </>
  );
}
