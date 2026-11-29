import { useState } from 'react';
import { api } from '../../api.js';
import { useLoad } from '../../lib.js';
import { formatMoney } from '../../format.js';
import { Empty, ErrorNote, Loading } from '../../components.jsx';

const blank = { id: null, name: '', description: '', price: 0, active: true };

export default function AdminServices() {
  const { data, error, loading, reload } = useLoad(() => api.admin.services(), []);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save(e) {
    e.preventDefault();
    setFormError('');
    try {
      await api.admin.saveService(form.id, {
        name: form.name, description: form.description, active: form.active,
        price: Number(form.price),
      });
      setForm(null);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  return (
    <div className="stack">
      <p className="muted">Manage shared appointment services. Doctors can also create and price their own appointment services in the Doctor Portal; admin extra services are separate.</p>
      {form ? (
        <form className="card form-grid" onSubmit={save}>
          <h2>{form.id ? 'Edit service' : 'New service'}</h2>
          <label className="field">Name<input value={form.name} onChange={set('name')} required maxLength={100} /></label>
          <label className="field">Description<textarea rows={2} value={form.description} onChange={set('description')} maxLength={500} /></label>
          <label className="field">Price<input type="number" min={0} step="1" value={form.price} onChange={set('price')} required /></label>
          <label className="check"><input type="checkbox" checked={form.active} onChange={set('active')} /> Offered to customers</label>
          <ErrorNote>{formError}</ErrorNote>
          <div className="row">
            <button className="btn">Save service</button>
            <button type="button" className="btn secondary" onClick={() => { setForm(null); setFormError(''); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <div><button className="btn" onClick={() => setForm(blank)}>Add service</button></div>
      )}
      {data.length === 0 ? <Empty>No services yet. Add your first one.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Price</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong><br /><span className="muted">{s.description}</span></td>
                  <td>{formatMoney(s.price)}</td>
                  <td><span className={`badge ${s.active ? 'booked' : 'cancelled'}`}>{s.active ? 'active' : 'hidden'}</span></td>
                  <td className="actions"><button className="btn secondary small" onClick={() => setForm({ ...s })}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
