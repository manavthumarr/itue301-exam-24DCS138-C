import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function fetchParcels() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!response.ok) {
          throw new Error('Request failed');
        }

        const data = await response.json();
        if (active) {
          setParcels(Array.isArray(data.parcels) ? data.parcels : []);
        }
      } catch {
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchParcels();

    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const response = await fetch(`${API_URL}/parcels/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Unable to cancel parcel.');
        return;
      }

      // Update the single parcel in state without re-fetching
      setParcels((prev) => prev.map((p) => (p._id === data.parcel._id ? data.parcel : p)));
    } catch {
      setError('Unable to cancel parcel. Please try again.');
    }
  };

  // Client-side filtering derived during render without extra API requests
  const filteredParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section>
      <div className="page-header">
        <h1>My Parcels</h1>

        <div className="filter-bar">
          <label htmlFor="statusFilter">Filter by status:</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <div className="loading-state">Loading your parcels…</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card">No parcels found for the selected filter.</div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
