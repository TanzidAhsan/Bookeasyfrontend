import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../lib.js';
import { formatMoney } from '../format.js';
import { ErrorNote, Loading } from '../components.jsx';

const documentFields = [
  ['license', 'Medical license'],
  ['degree', 'Degree certificate'],
  ['government_id', 'Government photo ID'],
];

export default function DoctorRegisterPage() {
  const info = useLoad(() => Promise.all([api.info(), api.specialties()]), []);
  const [submitted, setSubmitted] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = new FormData(event.currentTarget);
      body.set('terms_accepted', String(accepted));
      body.set('terms_version', 'doctor-v2');
      body.set('accepted_commission', String(siteInfo.commissionPerCompleted));
      await api.registerDoctor(body);
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (info.loading) return <Loading />;
  if (info.error) return <ErrorNote>{info.error}</ErrorNote>;
  const [siteInfo, specialties] = info.data;
  if (submitted) {
    return (
      <section className="card auth">
        <h1>Application submitted</h1>
        <p>Your application is awaiting admin verification. You can log in now to set your specialty, services and chamber locations while you wait.</p>
        <Link className="btn" to="/login">Go to login</Link>
      </section>
    );
  }

  return (
    <section className="card form-grid auth doctor-application">
      <h1>Apply as a doctor</h1>
      <p className="muted">Submit your professional details and documents. Your profile will be visible after an administrator verifies your application.</p>
      <form className="form-grid" onSubmit={submit}>
        <label className="field">Full name<input name="name" autoComplete="name" maxLength={100} required /></label>
        <div className="row">
          <label className="field">Email<input name="email" type="email" autoComplete="email" maxLength={255} required /></label>
          <label className="field">Phone<input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></label>
        </div>
        <label className="field">Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={100} required /></label>
        <label className="field">Specialty
          <select name="title" defaultValue="" required>
            <option value="" disabled>Choose your specialty</option>
            {specialties.map((specialty) => <option key={specialty} value={specialty}>{specialty}</option>)}
          </select>
        </label>
        <label className="field">Qualifications<input name="qualifications" placeholder="Medical degrees and certifications" maxLength={500} required /></label>
        <label className="field">Years of experience<input name="experience_years" type="number" min={0} max={80} defaultValue={0} required /></label>
        <label className="field">Professional biography<textarea name="bio" rows={4} maxLength={1000} required /></label>
        <fieldset className="form-grid">
          <legend>Required verification documents</legend>
          <p className="muted">PDF, JPEG or PNG; maximum 5 MB per file.</p>
          {documentFields.map(([name, label]) => (
            <label className="field" key={name}>{label}<input name={name} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required /></label>
          ))}
        </fieldset>
        <details className="terms-disclosure">
          <summary>View terms and conditions and site commission</summary>
          <div>
            <p>You confirm that the information and documents you submit are accurate and authorize BookEasy to review them for verification.</p>
            <p>While your application is pending, you can log in and complete your profile and chamber setup. Your profile will not be bookable until the administrator verifies your application. After approval, the administrator may place the account on hold or remove access for policy or verification reasons.</p>
            <p>Patients pay the provider at the clinic. The site does not collect an additional booking charge from patients. The site commission is <strong>{formatMoney(siteInfo.commissionPerCompleted)} per completed patient visit</strong> and is recorded after the doctor marks the appointment complete.</p>
            <p className="muted">Commission shown is the current rate and may be changed by the site administrator. Any updated rate will be presented for acceptance before you submit an application under the updated terms.</p>
          </div>
        </details>
        <label className="check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} required /> I have read and accept the terms and current commission.</label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn block" disabled={busy}>{busy ? 'Submitting application…' : 'Submit application'}</button>
      </form>
      <p className="muted switch">Already applied? <Link to="/login">Log in</Link></p>
    </section>
  );
}
