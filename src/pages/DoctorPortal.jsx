import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLoad } from '../lib.js';
import { formatDate, formatMoney, formatTime, WEEKDAYS } from '../format.js';
import { Empty, ErrorNote, Loading, StatusBadge } from '../components.jsx';

function hoursForForm(savedHours = []) {
  return WEEKDAYS.map((_, weekday) => {
    const saved = savedHours.find((entry) => entry.weekday === weekday);
    return {
      weekday,
      open: !!saved,
      start_time: saved?.start_time || '09:00',
      end_time: saved?.end_time || '17:00',
    };
  });
}

function profileForm(profile) {
  return {
    name: profile.name,
    title: profile.title || '',
    bio: profile.bio || '',
    qualifications: profile.qualifications || '',
    experience_years: profile.experience_years ?? 0,
    service_ids: profile.service_ids || [],
    chambers: (profile.chambers || []).map((chamber) => {
      const serviceIds = chamber.service_ids || profile.service_ids || [];
      return {
        ...chamber,
        service_ids: serviceIds,
        hours: hoursForForm(chamber.hours),
      };
    }),
  };
}

function emptyWeeklyHours() {
  return WEEKDAYS.map((_, weekday) => ({
    weekday,
    open: false,
    start_time: '09:00',
    end_time: '17:00',
  }));
}

function createChamber(number, isPrimary, serviceIds) {
  return {
    name: `Chamber ${number}`,
    address: '',
    is_primary: isPrimary,
    active: true,
    service_ids: [...serviceIds],
    hours: emptyWeeklyHours(),
  };
}

// An active doctor needs one active primary chamber.
function setChamberAvailability(chambers, selectedIndex, isActive) {
  const updatedChambers = chambers.map((chamber, index) => {
    if (index === selectedIndex) {
      return {
        ...chamber,
        active: isActive,
        is_primary: isActive ? chamber.is_primary : false,
      };
    }

    return chamber;
  });

  const hasActivePrimary = updatedChambers.some((chamber) => chamber.active && chamber.is_primary);
  if (isActive && !hasActivePrimary) {
    return updatedChambers.map((chamber, index) => (
      index === selectedIndex ? { ...chamber, is_primary: true } : chamber
    ));
  }

  const wasPrimary = chambers[selectedIndex].is_primary;
  if (!isActive && wasPrimary) {
    const nextPrimaryIndex = updatedChambers.findIndex((chamber) => chamber.active);
    if (nextPrimaryIndex !== -1) {
      return updatedChambers.map((chamber, index) => (
        index === nextPrimaryIndex ? { ...chamber, is_primary: true } : chamber
      ));
    }
  }

  return updatedChambers;
}

function profilePayload(form) {
  return {
    name: form.name,
    title: form.title,
    bio: form.bio,
    qualifications: form.qualifications,
    experience_years: Number(form.experience_years),
    service_ids: form.service_ids,
    chambers: form.chambers.map((chamber) => ({
      id: chamber.id,
      name: chamber.name,
      address: chamber.address,
      is_primary: chamber.is_primary,
      active: chamber.active,
      service_ids: chamber.service_ids,
      hours: chamber.active
        ? chamber.hours
          .filter((entry) => entry.open)
          .map(({ weekday, start_time, end_time }) => ({ weekday, start_time, end_time }))
        : [],
    })),
  };
}

function DoctorProfileSetup({ data, onSaved }) {
  const [form, setForm] = useState(() => profileForm(data.profile));
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setForm(profileForm(data.profile)), [data.profile]);

  function updateProfileField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setSaved(false);
  }

  function updateChamber(index, changes) {
    setForm((current) => ({
      ...current,
      chambers: current.chambers.map((chamber, chamberIndex) => {
        if (chamberIndex === index) return { ...chamber, ...changes };
        if (changes.is_primary) return { ...chamber, is_primary: false };
        return chamber;
      }),
    }));
    setSaved(false);
  }

  function updateChamberHour(chamberIndex, selectedHourIndex, changes) {
    setForm((current) => ({
      ...current,
      chambers: current.chambers.map((chamber, index) => {
        if (index !== chamberIndex) return chamber;
        const hours = chamber.hours.map((hour, hourIndex) => (
          hourIndex === selectedHourIndex ? { ...hour, ...changes } : hour
        ));
        return { ...chamber, hours };
      }),
    }));
    setSaved(false);
  }

  function updateChamberService(chamberIndex, serviceId, selected) {
    setForm((current) => ({
      ...current,
      chambers: current.chambers.map((chamber, index) => {
        if (index !== chamberIndex) return chamber;
        const serviceIds = new Set(chamber.service_ids);
        if (selected) serviceIds.add(serviceId);
        else serviceIds.delete(serviceId);
        return { ...chamber, service_ids: [...serviceIds] };
      }),
    }));
    setSaved(false);
  }

  function addChamber() {
    setForm((current) => {
      const hasActivePrimary = current.chambers.some((chamber) => chamber.active && chamber.is_primary);
      return {
        ...current,
        chambers: [
          ...current.chambers,
          createChamber(current.chambers.length + 1, !hasActivePrimary, current.service_ids),
        ],
      };
    });
    setSaved(false);
  }

  function toggleChamber(index, isActive) {
    setForm((current) => ({
      ...current,
      chambers: setChamberAvailability(current.chambers, index, isActive),
    }));
    setSaved(false);
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setBusy(true);
    try {
      await api.doctor.saveProfile(profilePayload(form));
      setSaved(true);
      onSaved();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-grid" onSubmit={submit}>
      <div>
        <h2>Your profile and chambers</h2>
        <p className="muted">Choose your specialty and manage each chamber and its weekly availability. Admin verifies your application but does not manage your schedule.</p>
      </div>
      <div className="row">
        <label className="field">
          Display name
          <input
            value={form.name}
            onChange={(event) => updateProfileField('name', event.target.value)}
            maxLength={100}
            required
          />
        </label>
        <label className="field">Specialty
          <select
            value={form.title}
            onChange={(event) => updateProfileField('title', event.target.value)}
            required
          >
            <option value="" disabled>Choose your specialty</option>
            {data.specialties.map((specialty) => <option key={specialty} value={specialty}>{specialty}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        Qualifications
        <input
          value={form.qualifications}
          onChange={(event) => updateProfileField('qualifications', event.target.value)}
          maxLength={500}
          required
        />
      </label>
      <div className="row">
        <label className="field">
          Years of experience
          <input
            type="number"
            min="0"
            max="80"
            value={form.experience_years}
            onChange={(event) => updateProfileField('experience_years', event.target.value)}
            required
          />
        </label>
      </div>
      <label className="field">
        Professional biography
        <textarea
          value={form.bio}
          onChange={(event) => updateProfileField('bio', event.target.value)}
          maxLength={1000}
          rows={4}
          required
        />
      </label>
      <section className="form-grid">
        <div className="row">
          <h3>Chambers and hours</h3>
          <button type="button" className="btn secondary small" onClick={addChamber}>Add chamber</button>
        </div>
        <p className="muted">Add a location for each practice. Patients can book only during the hours you set for that chamber.</p>
        {form.chambers.map((chamber, chamberIndex) => (
          <fieldset className="form-grid" key={chamber.id || `new-${chamberIndex}`}>
            <legend>{chamber.name || `Chamber ${chamberIndex + 1}`}</legend>
            <div className="row">
              <label className="field">Chamber name
                <input value={chamber.name} onChange={(event) => updateChamber(chamberIndex, { name: event.target.value })} maxLength={100} required={chamber.active} />
              </label>
              <label className="field">Address
                <input value={chamber.address} onChange={(event) => updateChamber(chamberIndex, { address: event.target.value })} maxLength={255} required={chamber.active} />
              </label>
            </div>
            <div className="row">
              <label className="check"><input type="checkbox" checked={chamber.active} onChange={(event) => toggleChamber(chamberIndex, event.target.checked)} /> Accept bookings at this chamber</label>
              {chamber.active && (
                <label className="check"><input type="radio" name="primary-chamber" checked={chamber.is_primary} onChange={() => updateChamber(chamberIndex, { is_primary: true })} /> Primary chamber</label>
              )}
            </div>
            {chamber.active && (
              <div className="chamber-services">
                <strong>Services available at this chamber</strong>
                {data.profile.services?.length ? (
                  <div className="chamber-service-options">
                    {data.profile.services.map((service) => (
                      <label className="check" key={service.id}>
                        <input
                          type="checkbox"
                          aria-label={`${service.name} at ${chamber.name}`}
                          checked={chamber.service_ids.includes(service.id)}
                          onChange={(event) => updateChamberService(chamberIndex, service.id, event.target.checked)}
                        />
                        {service.name}
                      </label>
                    ))}
                  </div>
                ) : <p className="muted">Add an appointment service below before assigning services to this chamber.</p>}
              </div>
            )}
            {chamber.active && (
              <div className="hours">
                <strong>Weekly hours</strong>
                {chamber.hours.map((entry, hourIndex) => (
                  <div className="hours-row" key={entry.weekday}>
                    <label className="check"><input type="checkbox" checked={entry.open} onChange={(event) => updateChamberHour(chamberIndex, hourIndex, { open: event.target.checked })} /> {WEEKDAYS[entry.weekday]}</label>
                    {entry.open ? (
                      <>
                        <input type="time" aria-label={`${chamber.name} ${WEEKDAYS[entry.weekday]} start`} value={entry.start_time} onChange={(event) => updateChamberHour(chamberIndex, hourIndex, { start_time: event.target.value })} required />
                        <span className="muted hours-separator">to</span>
                        <input type="time" aria-label={`${chamber.name} ${WEEKDAYS[entry.weekday]} end`} value={entry.end_time} onChange={(event) => updateChamberHour(chamberIndex, hourIndex, { end_time: event.target.value })} required />
                      </>
                    ) : <span className="muted hours-closed">Closed</span>}
                  </div>
                ))}
              </div>
            )}
          </fieldset>
        ))}
        {!form.chambers.length && <Empty>No chambers added yet.</Empty>}
      </section>
      <ErrorNote>{error}</ErrorNote>
      {saved && <p className="muted" role="status">Profile and availability saved.</p>}
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save profile and availability'}</button>
    </form>
  );
}

const blankService = { id: null, name: '', description: '', price: 0, active: true };

function DoctorServicesSetup({ onSaved }) {
  const services = useLoad(() => api.doctor.services(), []);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');

  function updateServiceField(key, event) {
    const value = event.target.type === 'checkbox'
      ? event.target.checked
      : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setFormError('');
    try {
      await api.doctor.saveService(form.id, {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        active: form.active,
      });
      setForm(null);
      services.reload();
      onSaved();
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function hide(id) {
    setFormError('');
    try {
      await api.doctor.deleteService(id);
      services.reload();
      onSaved();
    } catch (error) {
      setFormError(error.message);
    }
  }

  if (services.loading) return <Loading label="Loading your appointment services" />;
  if (services.error) return <ErrorNote>{services.error}</ErrorNote>;

  return (
    <section className="card form-grid">
      <div>
        <h2>Your appointment services</h2>
        <p className="muted">Create the appointment types patients can book and set their prices. To appear in patient search, have at least one active service and an active chamber with weekly hours. Admin extra services are separate.</p>
      </div>
      {!form && <button type="button" className="btn" onClick={() => { setForm({ ...blankService }); setFormError(''); }}>Add appointment service</button>}
      {form && (
        <form className="form-grid" onSubmit={save}>
          <h3>{form.id ? 'Edit appointment service' : 'New appointment service'}</h3>
          <label className="field">
            Service name
            <input
              value={form.name}
              onChange={(event) => updateServiceField('name', event)}
              maxLength={100}
              required
            />
          </label>
          <label className="field">
            Description
            <textarea
              rows={2}
              value={form.description}
              onChange={(event) => updateServiceField('description', event)}
              maxLength={500}
            />
          </label>
          <label className="field">
            Price
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(event) => updateServiceField('price', event)}
              required
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(event) => updateServiceField('active', event)}
            />
            Available to patients
          </label>
          <ErrorNote>{formError}</ErrorNote>
          <div className="row">
            <button className="btn">Save appointment service</button>
            <button type="button" className="btn secondary" onClick={() => { setForm(null); setFormError(''); }}>Cancel</button>
          </div>
        </form>
      )}
      {!form && formError && <ErrorNote>{formError}</ErrorNote>}
      {services.data.length === 0 ? <Empty>Add at least one appointment service so patients can find and book you.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Price</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {services.data.map((service) => (
                <tr key={service.id}>
                  <td><strong>{service.name}</strong><br /><span className="muted">{service.description}</span></td>
                  <td>{formatMoney(service.price)}</td>
                  <td><StatusBadge status={service.active ? 'active' : 'cancelled'} /></td>
                  <td className="actions">
                    <button type="button" className="btn secondary small" onClick={() => { setForm({ ...service }); setFormError(''); }}>Edit</button>
                    {service.active && <button type="button" className="btn secondary small" onClick={() => hide(service.id)}>Hide</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DoctorAppointments() {
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');
  const list = useLoad(() => api.doctor.appointments(page), [page]);

  async function markCompleted(appointment) {
    if (!window.confirm(`Mark ${appointment.customer_name}'s ${appointment.service_name} as attended?`)) return;
    setActionError('');
    try {
      await api.doctor.complete(appointment.id);
      list.reload();
    } catch (error) {
      setActionError(error.message);
    }
  }

  if (list.loading) return <Loading />;
  if (list.error) return <ErrorNote>{list.error}</ErrorNote>;

  const { appointments, total, pageSize, upcoming, earnedCommission } = list.data;
  return (
    <>
      <div className="stats">
        <div className="stat card">
          <span className="muted">Upcoming bookings</span>
          <strong>{upcoming}</strong>
        </div>
        <div className="stat card">
          <span className="muted">Commission accrued from attended patients</span>
          <strong>{formatMoney(earnedCommission)}</strong>
        </div>
      </div>
      <p className="muted">Mark a booking attended only after the appointment. Commission is recorded for the site when you complete it; this portal does not collect or transfer money.</p>
      <ErrorNote>{actionError}</ErrorNote>
      {appointments.length === 0 ? <Empty>No upcoming or completed appointments yet.</Empty> : (
        <ul className="list">
          {appointments.map((appointment) => {
            return (
              <li className="appt" key={appointment.id}>
                <div>
                  <strong>{appointment.customer_name}</strong>
                  <div className="muted">{appointment.customer_phone || appointment.customer_email}</div>
                  <div>{appointment.service_name}</div>
                  {appointment.chamber_address && <div className="muted">{appointment.chamber_name} · {appointment.chamber_address}</div>}
                  <div className="muted">{formatDate(appointment.appointment_date)} · Serial #{appointment.serial_number}</div>
                  <div className="muted">Service value {formatMoney(appointment.price)} · {appointment.status === 'completed' ? 'Commission accrued' : 'Commission if completed'} {formatMoney(appointment.platform_fee)}</div>
                  {appointment.notes && <div className="muted note">“{appointment.notes}”</div>}
                </div>
                <div className="appt-side">
                  <StatusBadge status={appointment.status} />
                  {appointment.status === 'booked' && (
                    <button className="btn small" onClick={() => markCompleted(appointment)}>Mark attended</button>
                  )}
                  {appointment.status === 'completed' && <span className="badge completed">Commission accrued</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {total > 0 && (
        <div className="row appointments-pagination">
          <span className="muted">Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} appointments</span>
          <button className="btn secondary small" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <button className="btn secondary small" disabled={page * pageSize >= total} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      )}
    </>
  );
}

export default function DoctorPortal() {
  const profile = useLoad(() => api.doctor.profile(), []);

  if (profile.loading) return <Loading />;
  if (profile.error) return <ErrorNote>{profile.error}</ErrorNote>;

  const approved = profile.data.status === 'approved';
  return (
    <div className="stack">
      <h1>Doctor portal</h1>
      {!approved && (
        <div className="card">
          <strong>Application pending approval</strong>
          <p className="muted">You can set up your profile and availability now. Patients will not see or book your profile, and appointments will remain unavailable, until an administrator approves your application.</p>
        </div>
      )}
      <DoctorProfileSetup data={profile.data} onSaved={profile.reload} />
      <DoctorServicesSetup onSaved={profile.reload} />
      {approved ? <DoctorAppointments /> : <p className="muted">Once your profile is complete, the administrator can review your application. Your patient portal access will become available after approval.</p>}
    </div>
  );
}
