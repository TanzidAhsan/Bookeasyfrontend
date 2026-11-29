import { useState } from 'react';
import { api } from '../../api.js';
import { useLoad } from '../../lib.js';
import { formatMoney } from '../../format.js';
import { ErrorNote, Loading } from '../../components.jsx';

export default function Dashboard() {
  const { data: s, error, loading } = useLoad(() => api.admin.stats(), []);
  const feeSetting = useLoad(() => api.admin.commission(), []);
  const [commission, setCommission] = useState('');
  const [feeError, setFeeError] = useState('');
  const [feeSaved, setFeeSaved] = useState(false);

  async function saveCommission(event) {
    event.preventDefault();
    setFeeError('');
    setFeeSaved(false);
    try {
      await api.admin.saveCommission(Number(commission));
      setCommission('');
      setFeeSaved(true);
      feeSetting.reload();
    } catch (e) {
      setFeeError(e.message);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  const cards = [
    ['Today', s.today],
    ['Upcoming', s.upcoming],
    ['Completed', s.completed],
    ['Cancelled', s.cancelled],
    ['Customers', s.customers],
    ['Completed service fees', formatMoney(s.revenue)],
    ['Expected commission (pending attendance)', formatMoney(s.pendingCommission)],
    ['Accrued commission (completed)', formatMoney(s.earnedCommission)],
  ];
  const max = Math.max(1, ...s.byService.map((x) => x.count));

  return (
    <div className="stack">
      <div className="stats dashboard-stats">
        {cards.map(([label, value]) => (
          <div className="stat card" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <p className="muted">Amounts are calculated from appointments; payments are not collected or verified by the app.</p>
      <section className="card stack">
        <div>
          <h2>Site commission per attended appointment</h2>
          {feeSetting.loading ? <Loading /> : feeSetting.error ? <ErrorNote>{feeSetting.error}</ErrorNote> : (
            <p>Current commission: <strong>{formatMoney(feeSetting.data.commission_per_completed)}</strong> per completed appointment.</p>
          )}
          <p className="muted">Patients pay the doctor’s service fee at the clinic; no platform fee is added to their bill. Commission accrues when a doctor marks a visit completed. The app records commission but does not collect or transfer money.</p>
        </div>
        <form className="row" onSubmit={saveCommission}>
          <label className="field">Commission in BDT per completed appointment
            <input
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              required
              value={commission}
              onChange={(event) => { setCommission(event.target.value); setFeeSaved(false); }}
            />
          </label>
          <button className="btn" disabled={feeSetting.loading}>Save commission</button>
        </form>
        <ErrorNote>{feeError}</ErrorNote>
        {feeSaved && <p className="muted" role="status">Commission updated. New bookings will use this amount; existing bookings keep their original amount.</p>}
      </section>
      <section className="card">
        <h2>Most booked services</h2>
        {s.byService.length === 0 ? <p className="empty">No bookings yet.</p> : (
          <ul className="bars">
            {s.byService.map((x) => (
              <li key={x.name}>
                <span>{x.name}</span>
                <div className="bar"><i style={{ width: `${(x.count / max) * 100}%` }} /></div>
                <strong>{x.count}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
