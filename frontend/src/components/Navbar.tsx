import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const homePath = !user ? '/login' : user.role === 'USER' ? '/dashboard' : '/admin';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <div className="navbar-shell">
        <div className="navbar-brand">
          <Link to={homePath} className="navbar-brand-mark">
            CP
          </Link>
          <div className="navbar-brand-copy">
            <Link to={homePath} className="navbar-brand-title">
              Campus Pro Lost &amp; Found
            </Link>
            <span className="navbar-brand-subtitle">Student claims, custody review, and pickup operations</span>
          </div>
        </div>

        <div className="navbar-main">
          <div className="navbar-links">

            {user?.role === 'USER' && (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/report"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Report Lost Item
                </NavLink>
              </>
            )}
            {user && user.role !== 'USER' && (
              <>
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Admin Dashboard
                </NavLink>
                <NavLink
                  to="/admin/items"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Item Intake
                </NavLink>
                <NavLink
                  to="/admin/claims"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Claim Review
                </NavLink>
                <NavLink
                  to="/admin/slots"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Slot Management
                </NavLink>
                <NavLink
                  to="/admin/handover"
                  className={({ isActive }) => `navbar-link${isActive ? ' navbar-link-active' : ''}`}
                >
                  Handover
                </NavLink>
              </>
            )}
          </div>

          <div className="navbar-user">
            <button
              type="button"
              className="button-ghost theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              style={{ minHeight: '40px', padding: '0 12px', border: 'none' }}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            {user ? (
              <>
                <span className="user-pill">{user.name}</span>
                <button type="button" className="button-secondary" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <Link className="button-secondary" to="/login">
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
