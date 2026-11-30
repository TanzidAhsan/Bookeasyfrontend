import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Empty, ErrorNote, Loading } from '../components.jsx';
import { formatMoney } from '../format.js';
import { useLoad } from '../lib.js';
import { isShowcaseMode } from '../showcase.js';

export default function ExtraServices() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const showcaseMode = isShowcaseMode();
  const { data: services, error: loadError, loading } = useLoad(() => api.extraServices(), []);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function requestService(service) {
    if (showcaseMode) return;
    if (!user) {
      navigate('/login', { state: { from: '/extra-services' } });
      return;
    }
    if (user.role !== 'customer') return;
    setSelected(service);
    setMessage('');
    setError('');
    setSuccess('');
  }

  async function submitRequest(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.requestExtraService({ extra_service_id: selected.id, message });
      setSuccess(`Your request for ${selected.name} was sent. The admin will contact you about the next steps.`);
      setSelected(null);
      setMessage('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Loading extra services" />;
  if (loadError) return <ErrorNote>{loadError}</ErrorNote>;

  return (
    <div className="stack">
      <header>
        <h1>Extra services</h1>
        <p className="muted">
          {showcaseMode
            ? 'Explore sample services such as physical therapy and dietitian support. These are examples, not live offers.'
            : 'Explore services offered by the admin, such as physical therapy and dietitian support. These are separate from doctor appointments.'}
        </p>
        <p className="muted">
          {showcaseMode
            ? 'Sample prices are shown for preview only. No service requests or payments are accepted.'
            : 'Prices are shown below. Requesting a service does not book an appointment; the admin will contact you to coordinate the service and payment.'}
        </p>
      </header>

      {success && <p className="badge completed" role="status">{success}</p>}
      {services.length === 0 ? <Empty>No extra services are available right now.</Empty> : (
        <div className="extra-service-grid">
          {services.map((service) => (
            <article className="card extra-service-card" key={service.id}>
              <div>
                <h2>{service.name}</h2>
                {service.description && <p className="muted">{service.description}</p>}
              </div>
              <strong>{formatMoney(service.price)}</strong>
              <button
                type="button"
                className="btn"
                disabled={showcaseMode || (user && user.role !== 'customer')}
                onClick={() => requestService(service)}
              >
                {showcaseMode ? 'Unavailable in showcase' : !user ? 'Log in to request' : user.role === 'customer' ? 'Request this service' : 'Patient account required'}
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <form className="card form-grid" onSubmit={submitRequest}>
          <h2>Request {selected.name}</h2>
          <p className="muted">Listed price: {formatMoney(selected.price)}. The admin will contact you to coordinate details.</p>
          <label className="field">
            Details for the admin (optional)
            <textarea rows={3} maxLength={500} value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <div className="row">
            <button className="btn" disabled={submitting}>{submitting ? 'Sending…' : 'Send request'}</button>
            <button type="button" className="btn secondary" onClick={() => { setSelected(null); setError(''); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
