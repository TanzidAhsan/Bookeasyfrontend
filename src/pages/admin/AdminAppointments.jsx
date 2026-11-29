import { useState } from 'react';
import { api } from '../../api.js';
import { useLoad } from '../../lib.js';
import { formatDate, formatMoney } from '../../format.js';
import { Empty, ErrorNote, Loading, StatusBadge } from '../../components.jsx';

export default function AdminAppointments() {
  const staff = useLoad(() => api.staff(), []);
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [staffId, setStaffId] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');

  const list = useLoad(
    () => api.admin.appointments({ date, status, staff_id: staffId, page }),
    [date, status, staffId, page],
  );

  async function act(a, next) {
    const verb = next === 'completed' ? 'Mark as completed' : 'Cancel';
    if (!window.confirm(`${verb}: ${a.customer_name}, ${a.service_name}?`)) return;
    setActionError('');
    try {
      await api.admin.setStatus(a.id, next);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    }
  }

  return (
    <div className="stack">
      <div className="filters">
        <label className="field">Date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} /></label>
        <button className="btn secondary small" onClick={() => { setDate(''); setPage(1); }}>All dates</button>
        <label className="field">Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Any</option><option value="booked">Booked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="field">Doctor
          <select value={staffId} onChange={(e) => { setStaffId(e.target.value); setPage(1); }}>
            <option value="">Everyone</option>
            {(staff.data || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <ErrorNote>{actionError || list.error}</ErrorNote>
      {list.loading ? <Loading /> : list.data.appointments.length === 0 ? <Empty>No appointments match these filters.</Empty> : (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date / queue</th><th>Customer</th><th>Service</th><th>Doctor</th><th>Site commission</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {list.data.appointments.map((a) => {
                  return (
                    <tr key={a.id}>
                      <td>{formatDate(a.appointment_date)}<br /><strong>Serial #{a.serial_number}</strong></td>
                      <td>{a.customer_name}<br /><span className="muted">{a.customer_phone || a.customer_email}</span></td>
                      <td>{a.service_name}</td>
                      <td>{a.staff_name}{a.chamber_address && <div className="muted">{a.chamber_name} · {a.chamber_address}</div>}</td>
                      <td>
                        {formatMoney(a.platform_fee)}
                        <div className="muted">{a.status === 'completed' ? 'accrued' : a.status === 'booked' ? 'pending attendance' : 'not accrued'}</div>
                      </td>
                      <td><StatusBadge status={a.status} /></td>
                      <td className="actions">
                        {a.status === 'booked' && (
                          <>
                            <button className="btn small" onClick={() => act(a, 'completed')}>Complete</button>
                            <button className="btn secondary small" onClick={() => act(a, 'cancelled')}>Cancel</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row appointments-pagination">
            <span className="muted">
              Showing {(page - 1) * list.data.pageSize + 1}–{Math.min(page * list.data.pageSize, list.data.total)} of {list.data.total} appointments
            </span>
            <button className="btn secondary small" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
            <button className="btn secondary small" disabled={page * list.data.pageSize >= list.data.total} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
