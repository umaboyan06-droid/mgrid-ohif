import { Link } from 'react-router-dom';
import { Card, Badge, Button } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { formatDoctorName } from '../../services/doctorService';
import './DoctorCard.css';

function DoctorCard({ doctor }) {
  return (
    <Card>
      <div className="doctor-card">
        <div className="doctor-card__avatar">
          <span>{doctor.fullName.charAt(0)}</span>
        </div>
        <div className="doctor-card__info">
          <h3 className="doctor-card__name">{formatDoctorName(doctor)}</h3>
          <Badge variant="neutral">{doctor.speciality}</Badge>
          <p className="doctor-card__rating">
            ★ {doctor.rating} ({doctor.reviewCount} reviews)
          </p>
          <p className="doctor-card__bio">{doctor.bio}</p>
        </div>
        <div className="doctor-card__actions">
          <Link to={ROUTES.DOCTOR_PROFILE.replace(':doctorId', doctor.id)}>
            <Button variant="secondary">View profile</Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}

export default DoctorCard;
