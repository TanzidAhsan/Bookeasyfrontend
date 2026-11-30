import { NavLink, useLocation } from 'react-router-dom';
import { formatDate, formatMoney } from '../format.js';
import { StatusBadge } from '../components.jsx';
import {
  demoDoctorApplications,
  demoExtraServiceRequests,
  demoExtraServices,
  demoServices,
  getDemoAdminAppointments,
} from '../showcaseData.js';

function AdminOverview() {
  const upcomingAppointments = getDemoAdminAppointments()
    .filter((appointment) => appointment.status === 'booked').length;
  const cards = [
    ['Sample doctors', '3'],
    ['Upcoming sample bookings', String(upcomingAppointments)],
    ['Extra services', String(demoExtraServices.length)],
    ['Applications needing review', '1'],
  ];

  return (
    <div className="stack">
      <div className="stats dashboard-stats">
        {cards.map(([label, value]) => (
          <div className="stat card" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <section className="card stack">
        <div>
          <h2>Platform overview</h2>
          <p className="muted">Admins verify doctors and manage shared services, extra services, and requests.</p>
        </div>
        <p>Sample site commission: <strong>{formatMoney(10)}</strong> per completed appointment.</p>
        <p className="muted">The figures and activity on this page are fictional and are not connected to a live database.</p>
      </section>
    </div>
  );
}

function AdminAppointmentsPreview() {
  return (
    <section className="card stack">
      <div>
        <h2>Appointments</h2>
        <p className="muted">Sample queue entries; status changes and cancellations are disabled.</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Date / serial</th><th>Patient</th><th>Service</th><th>Doctor and chamber</th><th>Status</th></tr></thead>
          <tbody>
            {getDemoAdminAppointments().map((appointment) => (
              <tr key={appointment.id}>
                <td>{formatDate(appointment.appointment_date)}<br /><strong>Serial #{appointment.serial_number}</strong></td>
                <td>{appointment.customer_name}</td>
                <td>{appointment.service_name}<br /><span className="muted">{formatMoney(appointment.price)}</span></td>
                <td>{appointment.staff_name}<br /><span className="muted">{appointment.chamber_name}</span></td>
                <td><StatusBadge status={appointment.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ServicesTable({ services, title, description }) {
  return (
    <section className="card stack">
      <div>
        <h2>{title}</h2>
        <p className="muted">{description}</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Description</th><th>Price</th><th>Status</th></tr></thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id}>
                <td><strong>{service.name}</strong></td>
                <td>{service.description}</td>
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

function AdminServiceRequestsPreview() {
  return (
    <section className="card stack">
      <div>
        <h2>Extra service requests</h2>
        <p className="muted">Sample patient requests; contact details and status controls are not provided.</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Patient</th><th>Details</th><th>Status</th></tr></thead>
          <tbody>
            {demoExtraServiceRequests.map((request) => (
              <tr key={request.id}>
                <td><strong>{request.service_name}</strong><br /><span className="muted">{formatMoney(request.price)}</span></td>
                <td>{request.customer_name}</td>
                <td>{request.message}</td>
                <td><StatusBadge status={request.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function AdminApplicationsPreview() {
  return (
    <section className="card stack">
      <div>
        <h2>Doctor applications</h2>
        <p className="muted">A sample view of verification status. Approve, hold, and remove controls are disabled.</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Doctor</th><th>Specialty / qualifications</th><th>Experience</th><th>Sample chamber</th><th>Status</th></tr></thead>
          <tbody>
            {demoDoctorApplications.map((application) => (
              <tr key={application.name}>
                <td><strong>{application.name}</strong></td>
                <td>{application.title}<br /><span className="muted">{application.qualifications}</span></td>
                <td>{application.experience_years} years</td>
                <td>{application.chamber_name}</td>
                <td><StatusBadge status={application.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdminShowcase() {
  const { pathname } = useLocation();
  const section = pathname.replace(/^\/admin\/?/, '');
  const view = section === 'appointments'
    ? <AdminAppointmentsPreview />
    : section === 'services'
      ? <ServicesTable services={demoServices} title="Shared appointment services" description="Sample services available for doctors to offer." />
      : section === 'extra-services'
        ? <ServicesTable services={demoExtraServices} title="Extra services" description="Sample admin-managed services, separate from doctor appointments." />
        : section === 'extra-service-requests'
          ? <AdminServiceRequestsPreview />
          : section === 'doctor-applications'
            ? <AdminApplicationsPreview />
            : <AdminOverview />;

  return (
    <div className="stack">
      <header className="showcase-portal-heading">
        <div>
          <p className="eyebrow">Administration experience</p>
          <h1>Admin portal preview</h1>
          <p className="muted">Browse sample dashboard, verification, appointment, and service screens.</p>
        </div>
        <span className="showcase-nav-badge">Read-only preview</span>
      </header>
      <nav className="tabs" aria-label="Admin portal sections">
        <NavLink to="/admin" end>Dashboard</NavLink>
        <NavLink to="/admin/appointments">Appointments</NavLink>
        <NavLink to="/admin/services">Shared services</NavLink>
        <NavLink to="/admin/extra-services">Extra services</NavLink>
        <NavLink to="/admin/extra-service-requests">Service requests</NavLink>
        <NavLink to="/admin/doctor-applications">Doctor applications</NavLink>
      </nav>
      <div className="showcase-banner" role="note">
        Sample information only. Doctor verification, appointment management, and service updates are disabled.
      </div>
      {view}
    </div>
  );
}
