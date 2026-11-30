import { NavLink, useLocation } from 'react-router-dom';
import { formatDate, formatMoney, WEEKDAYS } from '../format.js';
import { StatusBadge } from '../components.jsx';
import { demoServices, demoStaff, getDemoDoctorAppointments } from '../showcaseData.js';

const doctor = demoStaff[0];
const doctorServices = demoServices.filter((service) => doctor.service_ids.includes(service.id));

function DoctorProfilePreview() {
  return (
    <div className="stack">
      <section className="card">
        <div className="row showcase-portal-heading">
          <div>
            <p className="eyebrow">Sample doctor account</p>
            <h2>{doctor.name}</h2>
            <p className="muted">{doctor.title} · {doctor.qualifications}</p>
          </div>
          <span className="badge completed">Verified sample</span>
        </div>
        <p>{doctor.bio}</p>
        <p className="muted">{doctor.experience_years} years of experience · Profile and schedule are examples.</p>
      </section>

      <section className="card stack">
        <div>
          <h2>Chambers and weekly hours</h2>
          <p className="muted">Doctors manage their own locations, services, and availability.</p>
        </div>
        {doctor.chambers.map((chamber) => (
          <article className="card" key={chamber.id}>
            <h3>{chamber.name}{chamber.is_primary ? ' · Primary' : ''}</h3>
            <p className="muted">{chamber.address}</p>
            <p><strong>Services:</strong> {doctorServices
              .filter((service) => chamber.service_ids.includes(service.id))
              .map((service) => service.name).join(', ')}</p>
            <ul className="profile-list">
              {chamber.hours.map((hour) => (
                <li key={hour.weekday}>{WEEKDAYS[hour.weekday]}: {hour.start_time}–{hour.end_time}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </div>
  );
}

function DoctorServicesPreview() {
  return (
    <section className="card stack">
      <div>
        <h2>Appointment services</h2>
        <p className="muted">Sample services configured by this doctor. Changes are disabled in the showcase.</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Price</th><th>Status</th></tr></thead>
          <tbody>
            {doctorServices.map((service) => (
              <tr key={service.id}>
                <td><strong>{service.name}</strong><br /><span className="muted">{service.description}</span></td>
                <td>{formatMoney(service.price)}</td>
                <td><StatusBadge status="active" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DoctorAppointmentsPreview() {
  const appointments = getDemoDoctorAppointments();
  const upcoming = appointments.filter((appointment) => appointment.status === 'booked').length;
  const earnedCommission = appointments
    .filter((appointment) => appointment.status === 'completed')
    .reduce((total, appointment) => total + appointment.platform_fee, 0);

  return (
    <div className="stack">
      <div className="stats">
        <div className="stat card"><span className="muted">Upcoming sample bookings</span><strong>{upcoming}</strong></div>
        <div className="stat card"><span className="muted">Sample accrued commission</span><strong>{formatMoney(earnedCommission)}</strong></div>
      </div>
      <section className="card stack">
        <div>
          <h2>Patient appointments</h2>
          <p className="muted">Names and bookings below are fictional. Mark-attended actions are not available.</p>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Patient</th><th>Service and chamber</th><th>Date / serial</th><th>Status</th></tr></thead>
            <tbody>
              {appointments.map((appointment) => (
                <tr key={appointment.id}>
                  <td>{appointment.customer_name}</td>
                  <td>{appointment.service_name}<br /><span className="muted">{appointment.chamber_name}</span></td>
                  <td>{formatDate(appointment.appointment_date)}<br /><strong>Serial #{appointment.serial_number}</strong></td>
                  <td><StatusBadge status={appointment.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function DoctorShowcase() {
  const { pathname } = useLocation();
  const section = pathname.endsWith('/appointments')
    ? 'appointments'
    : pathname.endsWith('/services') ? 'services' : 'profile';

  return (
    <div className="stack">
      <header className="showcase-portal-heading">
        <div>
          <p className="eyebrow">Doctor experience</p>
          <h1>Doctor portal preview</h1>
          <p className="muted">Explore a sample doctor profile, chambers, appointment services, and queue.</p>
        </div>
        <span className="showcase-nav-badge">Read-only preview</span>
      </header>
      <nav className="tabs" aria-label="Doctor portal sections">
        <NavLink to="/doctor" end>Profile & chambers</NavLink>
        <NavLink to="/doctor/services">Appointment services</NavLink>
        <NavLink to="/doctor/appointments">Appointments</NavLink>
      </nav>
      <div className="showcase-banner" role="note">
        Sample data only. Profile edits, service changes, and appointment actions are disabled.
      </div>
      {section === 'appointments'
        ? <DoctorAppointmentsPreview />
        : section === 'services' ? <DoctorServicesPreview /> : <DoctorProfilePreview />}
    </div>
  );
}
