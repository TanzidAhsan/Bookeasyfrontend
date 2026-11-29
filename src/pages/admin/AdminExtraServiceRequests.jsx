import { useState } from 'react';
import { api } from '../../api.js';
import { Empty, ErrorNote, Loading } from '../../components.jsx';
import { formatMoney } from '../../format.js';
import { useLoad } from '../../lib.js';

export default function AdminExtraServiceRequests() {
  const { data, error, loading, reload } = useLoad(() => api.admin.extraServiceRequests(), []);
  const [changes, setChanges] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [actionError, setActionError] = useState('');

  async function saveStatus(id) {
    setActionError('');
    setSavingId(id);
    try {
      await api.admin.setExtraServiceRequestStatus(id, changes[id]);
      setChanges((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      reload();
    } catch (saveError) {
      setActionError(saveError.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  return (
    <div className="stack">
      <div>
        <h2>Patient requests</h2>
        <p className="muted">Contact patients to coordinate these standalone services; no doctor appointment is created.</p>
      </div>
      <ErrorNote>{actionError}</ErrorNote>
      {data.length === 0 ? <Empty>No extra service requests yet.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Service request</th><th>Patient</th><th>Details</th><th>Status</th></tr></thead>
            <tbody>
              {data.map((request) => {
                const status = changes[request.id] ?? request.status;
                return (
                  <tr key={request.id}>
                    <td><strong>{request.service_name}</strong><br /><span className="muted">{formatMoney(request.price)}</span><br /><span className="muted">{request.created_at}</span></td>
                    <td>{request.customer_name}<br /><a href={`mailto:${request.customer_email}`}>{request.customer_email}</a>{request.customer_phone && <><br />{request.customer_phone}</>}</td>
                    <td>{request.message || <span className="muted">No details provided</span>}</td>
                    <td>
                      <div className="row">
                        <label className="field">
                          <span className="sr">Status for {request.customer_name}</span>
                          <select value={status} onChange={(event) => setChanges((current) => ({ ...current, [request.id]: event.target.value }))}>
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="closed">Closed</option>
                          </select>
                        </label>
                        {status !== request.status && (
                          <button className="btn secondary small" disabled={savingId === request.id} onClick={() => saveStatus(request.id)}>
                            {savingId === request.id ? 'Saving…' : 'Save'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
