import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../lib.js';
import { formatDate, formatMoney } from '../format.js';
import { Empty, ErrorNote, Loading, StatusBadge } from '../components.jsx';

export default function MyAppointments() {
  const { data, error, loading, reload } = useLoad(() => Promise.all([api.myAppointments(), api.info()]), []);
  const [actionError, setActionError] = useState('');

  async function cancel(a) {
    if (!window.confirm(`Cancel ${a.service_name} with ${a.staff_name}?`)) return;
    setActionError('');
    try {
      await api.cancel(a.id);
      reload();
    } catch (e) {
      setActionError(e.message);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  const [appointments, info] = data;
  const isUpcoming = (a) => a.status === 'booked' && a.appointment_date >= info.today;
  const upcoming = appointments.filter(isUpcoming).sort((a, b) => (
    a.appointment_date.localeCompare(b.appointment_date) || a.serial_number - b.serial_number
  ));
  const history = appointments.filter((a) => !isUpcoming(a));

  const Row = ({ a, canCancel }) => (
    <li className="appt">
      <div>
        <strong>{a.service_name}</strong> with {a.staff_name}
        {a.chamber_address && <div className="muted">{a.chamber_name} · {a.chamber_address}</div>}
        <div className="muted">{formatDate(a.appointment_date)} · Serial number {a.serial_number} · {formatMoney(a.price)} payable at clinic</div>
        {a.status === 'booked' && a.appointment_date === info.today && <div className="muted">For same-day changes, contact the clinic.</div>}
        {a.notes && <div className="muted note">“{a.notes}”</div>}
      </div>
      <div className="appt-side">
        <StatusBadge status={a.status} />
        {canCancel && <button className="btn secondary small" onClick={() => cancel(a)}>Cancel</button>}
      </div>
    </li>
  );

  return (
    <div className="stack">
      <h1>My appointments</h1>
      <ErrorNote>{actionError}</ErrorNote>
      <section>
        <h2>Upcoming</h2>
        {upcoming.length === 0 ? <Empty>Nothing booked. <Link to="/">Book an appointment</Link></Empty> : <ul className="list">{upcoming.map((a) => <Row key={a.id} a={a} canCancel={a.appointment_date > info.today} />)}</ul>}
      </section>
      {history.length > 0 && (
        <section>
          <h2>History</h2>
          <ul className="list">{history.map((a) => <Row key={a.id} a={a} />)}</ul>
        </section>
      )}
    </div>
  );
}
