import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="stack">
      <h1>Admin</h1>
      <nav className="tabs" aria-label="Admin sections">
        <NavLink to="/admin" end>Dashboard</NavLink>
        <NavLink to="/admin/appointments">Appointments</NavLink>
        <NavLink to="/admin/services">Shared appointment services</NavLink>
        <NavLink to="/admin/extra-services">Extra services</NavLink>
        <NavLink to="/admin/extra-service-requests">Service requests</NavLink>
        <NavLink to="/admin/doctor-applications">Doctor applications</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
