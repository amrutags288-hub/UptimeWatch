import { useState } from 'react';
import api, { errorMessage } from '../api';

const INTERVALS = [1, 5, 10, 30, 60];

export default function MonitorForm({ monitor, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: monitor?.name || '',
    url: monitor?.url || 'https://',
    intervalMinutes: monitor?.intervalMinutes || 5,
    expectedStatus: monitor?.expectedStatus || 200,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = { ...form, intervalMinutes: Number(form.intervalMinutes), expectedStatus: Number(form.expectedStatus) };
    try {
      if (monitor) await api.put(`/monitors/${monitor._id}`, payload);
      else await api.post('/monitors', payload);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <h2>{monitor ? 'Edit monitor' : 'Add a monitor'}</h2>
        {error && <p className="alert" role="alert">{error}</p>}
        <label>Name<input value={form.name} onChange={set('name')} placeholder="My online shop" maxLength={80} required autoFocus /></label>
        <label>URL<input value={form.url} onChange={set('url')} placeholder="https://www.myonlineshop.com" required /></label>
        <div className="row">
          <label>Check every
            <select value={form.intervalMinutes} onChange={set('intervalMinutes')}>
              {INTERVALS.map((m) => <option key={m} value={m}>{m === 60 ? '1 hour' : `${m} min`}</option>)}
            </select>
          </label>
          <label>Expected status code
            <input type="number" min="100" max="599" value={form.expectedStatus} onChange={set('expectedStatus')} required />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving...' : monitor ? 'Save changes' : 'Add monitor'}</button>
        </div>
      </form>
    </div>
  );
}
