import { formatDateTime } from '../../utils/formatDate';
import './RecordCard.css';

// RecordCard displays a single medical record. It is intentionally read-only;
// editing is handled by a separate form component.
function RecordCard({ record, showPatient = false, children }) {
  return (
    <article className="record-card">
      <header className="record-card__header">
        <div className="record-card__primary">
          <h3 className="record-card__title">{record.title}</h3>
          <span className="record-card__date">{formatDateTime(record.date)}</span>
        </div>
        <div className="record-card__meta">
          {showPatient && (
            <span className="record-card__patient">{record.patientName}</span>
          )}
          <span className="record-card__doctor">{record.doctorName}</span>
        </div>
      </header>

      {record.diagnosis && (
        <div className="record-card__row">
          <strong>Diagnosis:</strong>
          <span>{record.diagnosis}</span>
        </div>
      )}

      <div className="record-card__row">
        <strong>Summary:</strong>
        <p>{record.summary}</p>
      </div>

      {record.notes && (
        <div className="record-card__row">
          <strong>Notes:</strong>
          <p>{record.notes}</p>
        </div>
      )}

      {children && <div className="record-card__actions">{children}</div>}
    </article>
  );
}

export default RecordCard;
