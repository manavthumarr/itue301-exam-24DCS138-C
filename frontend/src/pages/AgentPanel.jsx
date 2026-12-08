import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  useEffect(() => {
    let active = true;

    async function loadAgentData() {
      setLoading(true);
      setError('');
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();

        if (active) {
          setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
          setHubs(Array.isArray(hubsData.hubs) ? hubsData.hubs : []);
        }
      } catch {
        if (active) setError('Unable to load agent operations data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const advanceParcelStatus = async (parcel) => {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    try {
      const res = await fetch(`${API_URL}/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update parcel status');
        return;
      }

      setParcels((prev) => prev.map((p) => (p._id === data.parcel._id ? data.parcel : p)));
    } catch {
      setError('Failed to update parcel status.');
    }
  };

  const toggleHubStatus = async (hubId) => {
    try {
      const res = await fetch(`${API_URL}/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to toggle hub status');
        return;
      }

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
    } catch {
      setError('Failed to toggle hub status.');
    }
  };

  return (
    <section className="card">
      <h1 style={{ marginTop: 0 }}>Agent Operations Panel</h1>
      <p style={{ color: '#475569' }}>
        Manage parcel delivery status transitions and operational hub availability.
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading-state">Loading agent dashboard…</div>}

      {!loading && (
        <>
          <div className="agent-section">
            <h2>Parcel Status Updates</h2>
            {parcels.length === 0 ? (
              <p>No parcels available for status updates.</p>
            ) : (
              <table className="agent-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Destination</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((parcel) => {
                    const idx = FLOW.indexOf(parcel.status);
                    const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                    return (
                      <tr key={parcel._id}>
                        <td>{parcel.trackingId}</td>
                        <td>{parcel.destinationCity}</td>
                        <td>{parcel.status}</td>
                        <td>
                          {nextStatus ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => advanceParcelStatus(parcel)}
                            >
                              Move to {nextStatus}
                            </button>
                          ) : (
                            <span>No further action</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="agent-section">
            <h2>Hub Operational Controls</h2>
            <table className="agent-table">
              <thead>
                <tr>
                  <th>Hub</th>
                  <th>City</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hubs.map((hub) => (
                  <tr key={hub._id}>
                    <td>{hub.name}</td>
                    <td>{hub.city}</td>
                    <td>{hub.isOperational ? 'Operational' : 'Inactive'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => toggleHubStatus(hub._id)}
                      >
                        Toggle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
