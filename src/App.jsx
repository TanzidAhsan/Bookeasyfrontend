import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Book from './pages/Book.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DoctorRegisterPage from './pages/DoctorRegisterPage.jsx';
import MyAppointments from './pages/MyAppointments.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import AdminAppointments from './pages/admin/AdminAppointments.jsx';
import AdminServices from './pages/admin/AdminServices.jsx';
import AdminExtraServices from './pages/admin/AdminExtraServices.jsx';
import AdminExtraServiceRequests from './pages/admin/AdminExtraServiceRequests.jsx';
import AdminDoctorApplications from './pages/admin/AdminDoctorApplications.jsx';
import DoctorPortal from './pages/DoctorPortal.jsx';
import ExtraServices from './pages/ExtraServices.jsx';
import { isShowcaseMode } from './showcase.js';
import DoctorShowcase from './pages/DoctorShowcase.jsx';
import AdminShowcase from './pages/AdminShowcase.jsx';

function RequireAuth({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const showcaseMode = isShowcaseMode();
  return (
    <header className="site-nav">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
          <span>BookEasy</span>
        </Link>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Find a doctor</NavLink>
          <NavLink to="/extra-services">Extra services</NavLink>
          {showcaseMode ? (
            <>
              <NavLink to="/doctor">Doctor portal preview</NavLink>
              <NavLink to="/admin">Admin portal preview</NavLink>
            </>
          ) : (
            <>
              {user?.role === 'customer' && <NavLink to="/appointments">My appointments</NavLink>}
              {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
              {user?.role === 'doctor' && <NavLink to="/doctor">Doctor portal</NavLink>}
            </>
          )}
        </nav>
        <div className="nav-user">
          {showcaseMode ? (
            <span className="showcase-nav-badge">Showcase</span>
          ) : user ? (
            <>
              <span className="nav-user-name">{user.name}</span>
              <button className="btn ghost" onClick={() => { logout(); navigate('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-login">Log in</Link>
              <Link to="/register" className="btn">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const showcaseMode = isShowcaseMode();

  return (
    <>
      <Nav />
      <main className="container">
        {showcaseMode && (
          <div className="showcase-banner" role="note">
            <strong>Read-only showcase.</strong> Listings and portal previews use fictional sample data. Logins, bookings, and service requests are disabled; nothing is submitted.
          </div>
        )}
        <Routes>
          <Route path="/" element={<Book />} />
          <Route path="/extra-services" element={<ExtraServices />} />
          <Route path="/login" element={showcaseMode ? <Navigate to="/" replace /> : <AuthPage mode="login" />} />
          <Route path="/register" element={showcaseMode ? <Navigate to="/" replace /> : <AuthPage mode="register" />} />
          <Route path="/doctor/register" element={showcaseMode ? <Navigate to="/" replace /> : <DoctorRegisterPage />} />
          <Route path="/appointments" element={showcaseMode ? <Navigate to="/" replace /> : <RequireAuth role="customer"><MyAppointments /></RequireAuth>} />
          {showcaseMode ? (
            <>
              <Route path="/doctor/*" element={<DoctorShowcase />} />
              <Route path="/admin/*" element={<AdminShowcase />} />
            </>
          ) : (
            <>
              <Route path="/doctor" element={<RequireAuth role="doctor"><DoctorPortal /></RequireAuth>} />
              <Route path="/admin" element={<RequireAuth role="admin"><AdminLayout /></RequireAuth>}>
                <Route index element={<Dashboard />} />
                <Route path="appointments" element={<AdminAppointments />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="extra-services" element={<AdminExtraServices />} />
                <Route path="extra-service-requests" element={<AdminExtraServiceRequests />} />
                <Route path="doctor-applications" element={<AdminDoctorApplications />} />
              </Route>
            </>
          )}
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Back to booking</Link></p>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </span>
            <span>BookEasy</span>
          </Link>
          <p>Thoughtful care starts with finding the right doctor.</p>
          <div className="footer-links">
            <Link to="/">Find a doctor</Link>
            <Link to="/extra-services">Extra services</Link>
            {showcaseMode ? (
              <>
                <Link to="/doctor">Doctor portal preview</Link>
                <Link to="/admin">Admin portal preview</Link>
              </>
            ) : <Link to="/doctor/register">For doctors</Link>}
          </div>
          <small>© {new Date().getFullYear()} BookEasy</small>
        </div>
      </footer>
    </>
  );
}
