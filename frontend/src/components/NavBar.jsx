import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="brand">
          SwiftParcel
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className="nav-link">
              Login
            </Link>
          )}

          {token && role !== 'agent' && (
            <>
              <Link to="/book" className="nav-link">
                Book Parcel
              </Link>
              <Link to="/my-parcels" className="nav-link">
                My Parcels
              </Link>
            </>
          )}

          {token && role === 'agent' && (
            <Link to="/agent" className="nav-link">
              Agent Panel
            </Link>
          )}

          {token && (
            <div className="nav-user">
              <span className="user-badge">
                {customer?.name || 'User'} ({role})
              </span>
              <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
