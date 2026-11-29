import { useState } from 'react';
import { api } from '../../api.js';
import { Empty, ErrorNote, Loading } from '../../components.jsx';
import { formatMoney } from '../../format.js';
import { useLoad } from '../../lib.js';

const blank = { id: null, name: '', description: '', price: 0, active: true };

export default function AdminExtraServices() {
  const { data, error, loading, reload } = useLoad(() => api.admin.extraServices(), []);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const set = (key) => (event) => setForm({
    ...form,
    [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  });

  async function save(event) {
    event.preventDefault();
    setFormError('');
    try {
      await api.admin.saveExtraService(form.id, {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        active: form.active,
      });
      setForm(null);
      reload();
    } catch (saveError) {
      setFormError(saveError.message);
    }
  }

  async function hide(id) {
    try {
      await api.admin.deleteExtraService(id);
      reload();
    } catch (deleteError) {
      setFormError(deleteError.message);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  return (
    <div className="stack">
      <div>
        <h2>Standalone offerings</h2>
        <p className="muted">These offerings are separate from appointment services and are not assigned to doctors.</p>
        {!form && <button className="btn" onClick={() => { setForm({ ...blank }); setFormError(''); }}>Add extra service</button>}
      </div>

      {form && (
        <form className="card form-grid" onSubmit={save}>
          <h2>{form.id ? 'Edit extra service' : 'New extra service'}</h2>
          <label className="field">Name<input value={form.name} onChange={set('name')} required maxLength={100} /></label>
          <label className="field">Description<textarea rows={2} value={form.description} onChange={set('description')} maxLength={500} /></label>
          <label className="field">Price<input type="number" min={0} step="0.01" value={form.price} onChange={set('price')} required /></label>
          <label className="check"><input type="checkbox" checked={form.active} onChange={set('active')} /> Available to patients</label>
          <ErrorNote>{formError}</ErrorNote>
          <div className="row">
            <button className="btn">Save extra service</button>
            <button type="button" className="btn secondary" onClick={() => { setForm(null); setFormError(''); }}>Cancel</button>
          </div>
        </form>
      )}

      {formError && !form && <ErrorNote>{formError}</ErrorNote>}
      {data.length === 0 ? <Empty>No extra services yet. Add one to publish it.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Extra service</th><th>Price</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.map((service) => (
                <tr key={service.id}>
                  <td><strong>{service.name}</strong><br /><span className="muted">{service.description}</span></td>
                  <td>{formatMoney(service.price)}</td>
                  <td><span className={`badge ${service.active ? 'booked' : 'cancelled'}`}>{service.active ? 'active' : 'hidden'}</span></td>
                  <td className="actions">
                    <button className="btn secondary small" onClick={() => { setForm({ ...service }); setFormError(''); }}>Edit</button>
                    {service.active && <button className="btn secondary small" onClick={() => hide(service.id)}>Hide</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
