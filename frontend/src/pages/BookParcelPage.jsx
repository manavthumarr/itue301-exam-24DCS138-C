import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadHubs() {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.hubs)) {
          setHubs(data.hubs);
          const firstOperational = data.hubs.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch {
        if (active) setError('Unable to load origin hubs.');
      } finally {
        if (active) setHubsLoading(false);
      }
    }

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived directly during render from controlled state values
  const numericWeight = parseFloat(weightKg);
  const estimatedCharge =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: numericWeight,
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Could not book parcel');
        return;
      }

      setBookedTrackingId(data.parcel?.trackingId || '');
      setDestinationCity('');
      setWeightKg('');
    } catch {
      setError('Failed to connect to server while booking parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: '580px', margin: '0 auto' }}>
      <h1 style={{ marginTop: 0 }}>Book a Parcel</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {bookedTrackingId && (
        <div className="alert alert-success">
          Parcel booked successfully! Your tracking ID is <strong>{bookedTrackingId}</strong>.
        </div>
      )}

      {hubsLoading ? (
        <div className="loading-state">Loading available hubs…</div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              required
            >
              <option value="">Select an origin hub</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name} — {hub.city} ({hub.pincode}){hub.isOperational ? '' : ' [Inactive]'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              required
              placeholder="e.g. Mumbai"
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Weight (kg)</label>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
              placeholder="0.1 to 30 kg"
            />
          </div>

          <div className="form-group">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express (1.5x)</option>
            </select>
          </div>

          <div className="estimate-box">Estimated charge: ₹{estimatedCharge}</div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Booking Parcel…' : 'Confirm Booking'}
          </button>
        </form>
      )}
    </section>
  );
}
