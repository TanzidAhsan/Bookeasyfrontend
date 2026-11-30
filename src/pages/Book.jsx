import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { buildDays, useLoad } from '../lib.js';
import { WEEKDAYS, formatDate, formatMoney, formatTime } from '../format.js';
import { Empty, ErrorNote, Loading } from '../components.jsx';
import { isShowcaseMode } from '../showcase.js';

const DRAFT_KEY = 'bookeasy.draft';

function findMatchingSpecialties(specialties, staff, searchText) {
  const allSpecialties = [...new Set([
    ...specialties,
    ...staff.map((member) => member.title).filter(Boolean),
  ])].sort();
  const search = searchText.trim().toLowerCase();

  return allSpecialties.filter((specialty) => specialty.toLowerCase().includes(search));
}

function getAvailableDays(info, chamber) {
  if (!info || !chamber) return [];

  const chamberWeekdays = chamber.hours.map((hour) => hour.weekday);
  return buildDays(info.today, Math.min(info.windowDays, 28), chamberWeekdays)
    .map((day) => {
      const hours = chamber.hours.find((hour) => hour.weekday === day.weekday);
      if (!day.open || day.date !== info.today || !hours) return day;

      const [endHour, endMinute] = hours.end_time.split(':').map(Number);
      const chamberIsStillOpen = info.minutes < endHour * 60 + endMinute;
      return { ...day, open: chamberIsStillOpen };
    });
}

export default function Book() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const showcaseMode = isShowcaseMode();
  const catalog = useLoad(
    () => Promise.all([api.services(), api.staff(), api.specialties(), api.info()]),
    [],
  );

  const [specialty, setSpecialty] = useState('');
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [serviceId, setServiceId] = useState(null);
  const [staffId, setStaffId] = useState(null);
  const [chamberId, setChamberId] = useState(null);
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [profileStaff, setProfileStaff] = useState(null);

  useEffect(() => {
    if (!user) setDone(null);
  }, [user]);

  const [services, allStaff, specialties, info] = catalog.data || [[], [], [], null];
  const staffForSpecialty = allStaff.filter((member) => member.title === specialty);
  const staff = allStaff.find((member) => member.id === staffId);
  const chamber = staff?.chambers.find((item) => item.id === chamberId);
  const servicesForStaff = services.filter((item) => staff?.service_ids.includes(item.id));
  const chambersForStaff = staff?.chambers.filter((item) => (
    item.active && item.service_ids.some((id) => servicesForStaff.some((serviceItem) => serviceItem.id === id))
  )) || [];
  const servicesForChamber = servicesForStaff.filter((item) => chamber?.service_ids.includes(item.id));
  const service = servicesForChamber.find((item) => item.id === serviceId);
  const matchingSpecialties = findMatchingSpecialties(specialties, allStaff, specialtySearch);

  useEffect(() => {
    if (!catalog.data) return;
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    sessionStorage.removeItem(DRAFT_KEY);
    try {
      const draft = JSON.parse(raw);
      setSpecialty(draft.specialty || '');
      setStaffId(draft.staffId || null);
      setServiceId(draft.serviceId || null);
      setChamberId(draft.chamberId || null);
      setDate(draft.date || '');
    } catch { /* ignore a corrupt draft */ }
  }, [catalog.data]);

  const days = useMemo(() => getAvailableDays(info, chamber), [info, chamber]);

  function pickSpecialty(value) {
    setSpecialty(value);
    setStaffId(null);
    setServiceId(null);
    setChamberId(null);
    setDate('');
    setError('');
  }

  function changeSpecialty() {
    setSpecialtySearch('');
    pickSpecialty('');
  }

  function pickStaff(id) {
    setStaffId(id);
    setServiceId(null);
    setChamberId(null);
    setDate('');
    setError('');
  }

  function pickService(id) {
    setServiceId(id);
    setDate('');
    setError('');
  }

  function pickChamber(id) {
    setChamberId(id);
    setServiceId(null);
    setDate('');
    setError('');
  }

  function pickDate(value) {
    setDate(value);
    setError('');
  }

  async function confirm() {
    setError('');
    if (showcaseMode) {
      setError('Bookings are disabled in this showcase.');
      return;
    }
    if (!user) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ specialty, serviceId, staffId, chamberId, date }));
      navigate('/login', { state: { from: '/' } });
      return;
    }
    setSubmitting(true);
    try {
      setDone(await api.book({
        service_id: serviceId,
        staff_id: staffId,
        chamber_id: chamberId,
        date,
        notes,
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setSpecialty('');
    setSpecialtySearch('');
    setStaffId(null);
    setServiceId(null);
    setChamberId(null);
    setDate('');
    setNotes('');
    setDone(null);
    setError('');
  }

  if (catalog.loading) return <Loading label="Loading doctors and services" />;
  if (catalog.error) {
    return (
      <section className="card catalog-error">
        <p className="eyebrow">Connection problem</p>
        <h1>We couldn’t load doctor listings</h1>
        <p className="muted">
          Check your connection and try again. If the problem continues, the booking service may be offline.
        </p>
        <ErrorNote>{catalog.error}</ErrorNote>
        <button type="button" className="btn" onClick={catalog.reload}>
          Try again
        </button>
      </section>
    );
  }

  if (done) {
    const appointmentWeekday = new Date(`${done.appointment_date}T00:00:00Z`).getUTCDay();
    const appointmentHours = chamber?.hours.find((hour) => hour.weekday === appointmentWeekday);
    return (
      <section className="card confirmation" aria-live="polite">
        <h1>Your appointment is booked</h1>
        <p className="lead">{done.service_name} with {done.staff_name}</p>
        {done.chamber_name && <p>{done.chamber_name} · {done.chamber_address}</p>}
        <p className="when">{formatDate(done.appointment_date)}</p>
        <p className="lead">Your queue serial number: <strong>{done.serial_number}</strong></p>
        {appointmentHours && <p>Please arrive during chamber hours: {formatTime(appointmentHours.start_time)}–{formatTime(appointmentHours.end_time)}.</p>}
        <p><strong>Service fee: {formatMoney(done.price)} payable at the clinic.</strong></p>
        <p className="muted">You can cancel before the appointment date from your appointments page. Contact the clinic for same-day changes.</p>
        <div className="row">
          <Link to="/appointments" className="btn">View my appointments</Link>
          <button className="btn secondary" onClick={reset}>Book another</button>
        </div>
      </section>
    );
  }

  const ready = Boolean(service && staff && chamber && date);
  const bookingGuidance = showcaseMode
    ? 'Explore the sample listings. This preview does not accept bookings.'
    : !specialty
      ? 'Start by choosing a specialty.'
      : !staff
        ? 'Next, choose a doctor.'
        : !chamber
          ? 'Next, choose a clinic location.'
          : !service
            ? 'Next, choose an appointment service.'
            : !date
              ? 'Next, choose an available day.'
              : user
                ? 'Your choices are ready. Confirm to request your appointment.'
                : 'Your choices are saved when you log in or create an account.';
  const bookingButtonText = showcaseMode
    ? 'Bookings disabled in showcase'
    : submitting
      ? 'Booking…'
      : !ready
        ? 'Choose options above to continue'
        : user
          ? 'Book and get serial number'
          : 'Log in to finish booking';

  return (
    <div className="booking-page">
      <section className="book-hero">
        <div className="book-hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />Healthcare, made easier</p>
          <h1>Find a doctor</h1>
          <p className="hero-summary">
            {showcaseMode
              ? 'Explore sample doctor profiles, services, locations, and clinic hours in this interactive preview.'
              : 'Choose your specialty, compare verified doctors and their clinic hours, then book a day that works for you.'}
          </p>
          <div className="trust-points">
            <span><b aria-hidden="true">✓</b> {showcaseMode ? 'Sample doctor profiles' : 'Verified doctors'}</span>
            <span><b aria-hidden="true">✓</b> Clinic hours upfront</span>
            <span><b aria-hidden="true">✓</b> No time-slot guesswork</span>
          </div>
        </div>
        <aside className="hero-panel" aria-label={showcaseMode ? 'How to explore the showcase' : 'How booking works'}>
          <div className="hero-panel-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <rect x="7" y="11" width="34" height="29" rx="8" stroke="currentColor" strokeWidth="2.4" />
              <path d="M16 7v8M32 7v8M7 20h34M24 25v10M19 30h10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <p className="eyebrow">{showcaseMode ? 'A simpler way to explore' : 'A simpler way to book'}</p>
          <h2>Care, on your terms.</h2>
          <ol className="hero-steps">
            <li><span>01</span>Choose your specialist</li>
            <li><span>02</span>Compare locations and hours</li>
            <li><span>03</span>{showcaseMode ? 'Review services and clinic hours' : 'Get your daily queue number'}</li>
          </ol>
          <p className="hero-panel-note">
            {showcaseMode
              ? 'Browse the sample listings; this preview does not accept bookings.'
              : 'Clear clinic details before you book. No appointment time slots to work around.'}
          </p>
        </aside>
      </section>

      <div className="booking-intro">
        <div>
          <p className="eyebrow">Your next step</p>
          <h2>Book your visit</h2>
        </div>
        <p>
          {showcaseMode
            ? 'Browse sample specialties, doctor profiles, services and chambers.'
            : 'Start with a specialty and choose the doctor, service and chamber that suit you.'}
        </p>
      </div>

      <div className="book">
      <div className="steps">
        <section aria-labelledby="s1">
          <h2 id="s1"><span className="step-n">1</span>{specialty ? 'Selected specialty' : 'Search by specialty'}</h2>
          {specialty ? (
            <div className="selected-category card">
              <strong>{specialty}</strong>
              <button type="button" className="btn secondary small" onClick={changeSpecialty}>Change category</button>
            </div>
          ) : (
            <>
              <label className="field specialty-search">Search doctor categories
                <input
                  type="search"
                  placeholder="Search specialties"
                  value={specialtySearch}
                  onChange={(event) => setSpecialtySearch(event.target.value)}
                />
              </label>
              {matchingSpecialties.length ? (
                <div className="choices specialty-choices" role="group" aria-label="Doctor categories">
                  {matchingSpecialties.map((item) => {
                    const count = allStaff.filter((member) => member.title === item).length;
                    return (
                      <button
                        type="button"
                        key={item}
                        className="choice specialty-choice"
                        onClick={() => pickSpecialty(item)}
                      >
                        <strong>{item}</strong>
                        <span className="muted">{count} {count === 1 ? 'doctor' : 'doctors'}</span>
                      </button>
                    );
                  })}
                </div>
              ) : <Empty>No specialties match your search.</Empty>}
            </>
          )}
        </section>

        {specialty && (
          <section aria-labelledby="s2">
            <h2 id="s2"><span className="step-n">2</span>Choose a doctor</h2>
            {staffForSpecialty.length === 0 ? <Empty>No verified doctors are listed for this specialty yet.</Empty> : (
              <div className="choices">
                {staffForSpecialty.map((member) => (
                  <div className="staff-option" key={member.id}>
                    <button className={`choice ${member.id === staffId ? 'on' : ''}`} aria-pressed={member.id === staffId} onClick={() => pickStaff(member.id)}>
                      <strong>{member.name}</strong>
                      <span className="muted">{member.title}</span>
                      {member.chambers.filter((item) => item.active).length > 0 && (
                        <span className="muted">{member.chambers.filter((item) => item.active).length} chamber locations</span>
                      )}
                    </button>
                    <button type="button" className="btn secondary small" onClick={() => setProfileStaff(member)}>View profile</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {staff && (
          <section aria-labelledby="s3">
            <h2 id="s3"><span className="step-n">3</span>Choose a chamber</h2>
            {chambersForStaff.length === 0 ? <Empty>This doctor has no active chambers offering appointment services yet.</Empty> : (
              <div className="choices">
                {chambersForStaff.map((item) => (
                  <button key={item.id} className={`choice ${item.id === chamberId ? 'on' : ''}`} aria-pressed={item.id === chamberId} onClick={() => pickChamber(item.id)}>
                    <strong>{item.name}{item.is_primary ? ' · Primary' : ''}</strong>
                    <span className="muted">{item.address}</span>
                    <span className="chamber-hours">
                      <strong>Services offered here</strong>
                      {servicesForStaff.filter((serviceItem) => item.service_ids.includes(serviceItem.id)).map((serviceItem) => (
                        <span key={serviceItem.id}>{serviceItem.name} · {formatMoney(serviceItem.price)}</span>
                      ))}
                    </span>
                    {item.hours.length ? (
                      <span className="chamber-hours">
                        <strong>Weekly hours</strong>
                        {item.hours.map((hour) => (
                          <span key={hour.weekday}>
                            {WEEKDAYS[hour.weekday]}: {formatTime(hour.start_time)}–{formatTime(hour.end_time)}
                          </span>
                        ))}
                      </span>
                    ) : <span className="muted">No weekly hours listed.</span>}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {chamber && (
          <section aria-labelledby="s4">
            <h2 id="s4"><span className="step-n">4</span>Choose a service at {chamber.name}</h2>
            {servicesForChamber.length === 0 ? <Empty>No appointment services are available at this chamber.</Empty> : (
              <div className="choices">
                {servicesForChamber.map((item) => (
                  <button key={item.id} className={`choice ${item.id === serviceId ? 'on' : ''}`} aria-pressed={item.id === serviceId} onClick={() => pickService(item.id)}>
                    <strong>{item.name}</strong>
                    <span className="muted">{formatMoney(item.price)}</span>
                    {item.description && <span className="desc">{item.description}</span>}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {service && (
          <section aria-labelledby="s5">
            <h2 id="s5"><span className="step-n">5</span>Choose a day</h2>
            <p className="muted">
              {showcaseMode
                ? 'Sample clinic hours are shown for preview. No appointment will be submitted.'
                : "Choose an open day. Your serial number is assigned after booking; please arrive during the chamber's listed hours."}
            </p>
            <div className="days" role="group" aria-label="Days">
              {days.map((day) => (
                <button key={day.date} className={`day ${day.date === date ? 'on' : ''}`} disabled={!day.open} aria-pressed={day.date === date}
                  aria-label={`${formatDate(day.date)}${day.open ? '' : ', closed'}`} onClick={() => pickDate(day.date)}>
                  <span>{WEEKDAYS[day.weekday].slice(0, 3)}</span>
                  <strong>{Number(day.date.slice(8))}</strong>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <aside className="summary card" aria-label={showcaseMode ? 'Booking preview' : 'Your appointment'}>
        <h2>{showcaseMode ? 'Booking preview' : 'Your appointment'}</h2>
        <p id="booking-guidance" className="booking-guidance" role="status">{bookingGuidance}</p>
        <dl>
          <dt>Specialty</dt><dd>{specialty || <span className="muted">Choose a specialty</span>}</dd>
          <dt>Doctor</dt><dd>{staff ? staff.name : <span className="muted">Choose a doctor</span>}</dd>
          <dt>Service</dt><dd>{service ? service.name : <span className="muted">Choose a service</span>}</dd>
          <dt>Chamber</dt><dd>{chamber ? `${chamber.name} · ${chamber.address}` : <span className="muted">Choose a location</span>}</dd>
          <dt>Date</dt><dd>{date ? formatDate(date) : <span className="muted">Choose a day</span>}</dd>
          <dt>Service fee</dt><dd>{service ? formatMoney(service.price) : <span className="muted">-</span>}</dd>
        </dl>
        {service && (
          <p className="muted">
            {showcaseMode
              ? 'Sample pricing only. No payment is collected in this showcase.'
              : 'Pay the service fee at the clinic. Site commission is handled separately after the doctor completes the visit.'}
          </p>
        )}
        {ready && !showcaseMode && (
          <label className="field">
            Anything we should know? (optional)
            <textarea rows={3} maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
        )}
        <ErrorNote>{error}</ErrorNote>
        <button
          className="btn block"
          disabled={showcaseMode || !ready || submitting}
          onClick={confirm}
          aria-describedby="booking-guidance"
        >
          {bookingButtonText}
        </button>
      </aside>
      {profileStaff && (
        <div className="profile-backdrop" onClick={() => setProfileStaff(null)}>
          <section
            className="profile-dialog card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doctor-profile-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="btn ghost profile-close" aria-label="Close profile" onClick={() => setProfileStaff(null)}>×</button>
            <p className="eyebrow">Doctor profile</p>
            <h2 id="doctor-profile-title">{profileStaff.name}</h2>
            <p className="muted profile-title">{profileStaff.title}</p>
            {profileStaff.bio ? <p>{profileStaff.bio}</p> : <p className="muted">Profile information has not been added yet.</p>}
            {profileStaff.qualifications && <div><h3>Qualifications</h3><p>{profileStaff.qualifications}</p></div>}
            {profileStaff.experience_years != null && (
              <div><h3>Experience</h3><p>{profileStaff.experience_years} {profileStaff.experience_years === 1 ? 'year' : 'years'}</p></div>
            )}
            <div>
              <h3>Services</h3>
              <ul className="profile-list">
                {services.filter((item) => profileStaff.service_ids.includes(item.id)).map((item) => <li key={item.id}>{item.name} · {formatMoney(item.price)}</li>)}
              </ul>
            </div>
            <div>
              <h3>Chambers</h3>
              {profileStaff.chambers.filter((item) => item.active).length ? (
                profileStaff.chambers.filter((item) => item.active).map((item) => (
                  <div key={item.id}>
                    <strong>{item.name}{item.is_primary ? ' · Primary' : ''}</strong>
                    <p>{item.address}</p>
                    <p className="muted">Services offered here: {services
                      .filter((serviceItem) => item.service_ids.includes(serviceItem.id))
                      .map((serviceItem) => serviceItem.name).join(', ') || 'None listed'}</p>
                    {item.hours.length
                      ? <ul className="profile-list">{item.hours.map((hour) => <li key={hour.weekday}>{WEEKDAYS[hour.weekday]}: {formatTime(hour.start_time)}–{formatTime(hour.end_time)}</li>)}</ul>
                      : <p className="muted">No hours listed.</p>}
                  </div>
                ))
              ) : <p className="muted">No active chambers listed yet.</p>}
            </div>
            <button type="button" className="btn block" onClick={() => { pickStaff(profileStaff.id); setProfileStaff(null); }}>
              Choose {profileStaff.name}
            </button>
          </section>
        </div>
      )}
      </div>
    </div>
  );
}
