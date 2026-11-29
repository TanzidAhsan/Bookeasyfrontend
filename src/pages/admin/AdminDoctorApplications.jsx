import { useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';
import { useLoad } from '../../lib.js';
import { formatMoney } from '../../format.js';
import { Empty, ErrorNote, Loading } from '../../components.jsx';

const documentLabels = { license: 'Medical license', degree: 'Degree certificate', government_id: 'Government ID' };

export default function AdminDoctorApplications() {
  const applications = useLoad(() => api.admin.doctorApplications(), []);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState(null);
  const previewUrl = useRef(null);

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  async function updateStatus(application, status) {
    const action = status === 'approved' ? 'approve' : status === 'held' ? 'place on hold' : 'reject';
    if (!window.confirm(`Are you sure you want to ${action} ${application.name}?`)) return;
    setError('');
    setBusyId(application.staff_id);
    try {
      await api.admin.setDoctorApplicationStatus(application.staff_id, status);
      applications.reload();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function viewDocument(application, document) {
    setError('');
    setPreviewing(true);
    try {
      const file = await api.admin.previewDoctorDocument(application.staff_id, document.document_type);
      previewUrl.current = file.url;
      setPreview({
        ...file,
        label: documentLabels[document.document_type] || document.document_type,
        filename: document.original_name,
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPreviewing(false);
    }
  }

  function closePreview() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = null;
    setPreview(null);
  }

  if (applications.loading) return <Loading />;
  if (applications.error) return <ErrorNote>{applications.error}</ErrorNote>;

  return (
    <div className="stack">
      <p className="muted">Review each doctor's application documents and verify their identity. Doctors manage their own specialty, services, chambers and availability.</p>
      <ErrorNote>{error}</ErrorNote>
      {applications.data.length === 0 ? <Empty>No doctor applications yet.</Empty> : (
        <ul className="list">
          {applications.data.map((application) => (
            <li className="card form-grid" key={application.staff_id}>
              <div className="row application-heading">
                <div>
                  <h2>{application.name}</h2>
                  <div>{application.title}</div>
                  <div className="muted">{application.email} · {application.phone}</div>
                </div>
                <span className={`badge ${application.status === 'approved' ? 'completed' : ['rejected', 'removed'].includes(application.status) ? 'cancelled' : ''}`}>{application.status}</span>
              </div>
              <p>{application.bio}</p>
              <div><strong>Qualifications:</strong> {application.qualifications} · <strong>Experience:</strong> {application.experience_years} years</div>
              <div><strong>Chambers:</strong> {application.chambers.length
                ? application.chambers.filter((chamber) => chamber.active).map((chamber) => `${chamber.name}: ${chamber.address}`).join(' · ')
                : <span className="muted">Doctor has not added chambers yet</span>}</div>
              <div>
                <strong>Terms:</strong> {application.accepted_terms_version || 'Not recorded'}
                {' · '}<strong>Accepted commission:</strong> {application.accepted_commission == null ? 'Not recorded' : `${formatMoney(application.accepted_commission)} per completed visit`}
                {application.terms_accepted_at && <span className="muted"> · {new Date(application.terms_accepted_at).toLocaleString()}</span>}
              </div>
              <div className="row">
                {application.documents.map((document) => (
                  <button className="btn secondary small" key={document.document_type} disabled={previewing} onClick={() => viewDocument(application, document)}>
                    {previewing ? 'Loading preview…' : `View ${documentLabels[document.document_type] || document.document_type}`}
                  </button>
                ))}
                {application.documents.length === 0 && <span className="muted">No application documents available</span>}
              </div>
              <div className="row">
                {application.status === 'pending' && (
                  <>
                    <button className="btn small" disabled={busyId === application.staff_id || application.documents.length !== 3} onClick={() => updateStatus(application, 'approved')}>Approve</button>
                    <button className="btn secondary small" disabled={busyId === application.staff_id} onClick={() => updateStatus(application, 'rejected')}>Reject</button>
                  </>
                )}
                {application.status === 'approved' && (
                  <>
                    <button className="btn secondary small" disabled={busyId === application.staff_id} onClick={() => updateStatus(application, 'held')}>Place on hold</button>
                    <button className="btn secondary small" disabled={busyId === application.staff_id} onClick={() => updateStatus(application, 'removed')}>Remove access</button>
                  </>
                )}
                {application.status === 'held' && (
                  <>
                    <button className="btn small" disabled={busyId === application.staff_id} onClick={() => updateStatus(application, 'approved')}>Restore access</button>
                    <button className="btn secondary small" disabled={busyId === application.staff_id} onClick={() => updateStatus(application, 'removed')}>Remove access</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {preview && (
        <div className="document-preview-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closePreview(); }}>
          <section className="document-preview-dialog card" role="dialog" aria-modal="true" aria-labelledby="document-preview-title">
            <header className="row">
              <div>
                <h2 id="document-preview-title">{preview.label}</h2>
                <p className="muted">{preview.filename}</p>
              </div>
              <button type="button" className="btn secondary small" onClick={closePreview}>Close preview</button>
            </header>
            <div className="document-preview-body">
              {preview.contentType === 'application/pdf'
                ? <iframe className="document-preview-frame" title={preview.label} src={preview.url} />
                : <img className="document-preview-image" src={preview.url} alt={preview.label} />}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
