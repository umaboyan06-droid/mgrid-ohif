import { useParams, Link, useNavigate } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { Card, Badge, Button, Spinner } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { getDoctorById, formatDoctorName } from '../../services/doctorService';
import './DoctorProfilePage.css';

function DoctorProfilePage() {
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const {
    data: doctor,
    isLoading,
    error,
  } = useFetch(() => getDoctorById(doctorId), [doctorId]);

  usePageTitle(doctor ? formatDoctorName(doctor) : 'Doctor profile');

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return <p className="data-error">{error}</p>;
  }

  const bookingPath = ROUTES.BOOK_APPOINTMENT.replace(':doctorId', doctor.id);

  return (
    <div className="dashboard-page">
      <Link to={ROUTES.DOCTORS} className="back-link">← Back to doctors</Link>
      <h1>{formatDoctorName(doctor)}</h1>

      <div className="profile-grid">
        <Card title="About">
          <div className="profile-card__header">
            <div className="profile-card__avatar">
              <span>{doctor.fullName.charAt(0)}</span>
            </div>
            <div>
              <Badge variant="neutral">{doctor.speciality}</Badge>
              <p className="profile-card__rating">
                ★ {doctor.rating} ({doctor.reviewCount} reviews)
              </p>
            </div>
          </div>
          <p>{doctor.bio}</p>
          <Button onClick={() => navigate(bookingPath)}>Book appointment</Button>
        </Card>

        <Card title="Availability">
          <ul className="slot-list">
            {doctor.availableSlots.map((slot) => (
              <li key={slot} className="slot-list__item">
                <span>{new Date(slot).toLocaleString('en-GB')}</span>
                <Button
                  variant="secondary"
                  onClick={() => navigate(`${bookingPath}?slot=${encodeURIComponent(slot)}`)}
                >
                  Select
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default DoctorProfilePage;
