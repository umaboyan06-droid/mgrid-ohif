import { Badge, Button } from '../../components/common';
import { formatDateTime } from '../../utils/formatDate';
import './AppointmentCard.css';

function AppointmentCard({ appointment, showActions, onCancel, isProcessing }) {
  const canCancel = appointment.status === 'pending' || appointment.status === 'confirmed';

  return (
    <div className="appointment-card">
      <div className="appointment-card__header">
        <div>
          <strong className="appointment-card__name">{appointment.doctorName}</strong>
          <span className="appointment-card__meta">{appointment.speciality}</span>
        </div>
        <Badge variant={appointment.status}>{appointment.status}</Badge>
      </div>

      <p className="appointment-card__time">{formatDateTime(appointment.date)}</p>
      <p className="appointment-card__reason">{appointment.reason}</p>

      {showActions && canCancel && (
        <div className="appointment-card__actions">
          <Button
            variant="danger"
            onClick={() => onCancel(appointment.id)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

export default AppointmentCard;
