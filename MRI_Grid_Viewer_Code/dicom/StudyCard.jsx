import { Link } from 'react-router-dom';
import { Button, Badge } from '../../components/common';
import { formatDateTime } from '../../utils/formatDate';
import { formatFileSize } from '../../services/studyService';
import { STUDY_STATUS } from '../../utils/constants';
import StudyStatusTimeline from './StudyStatusTimeline';
import './StudyCard.css';

const STATUS_VARIANTS = {
  [STUDY_STATUS.CREATED]: 'neutral',
  [STUDY_STATUS.QUEUED]: 'info',
  [STUDY_STATUS.AI_PROCESSING]: 'warning',
  [STUDY_STATUS.AI_COMPLETE]: 'success',
  [STUDY_STATUS.RADIOLOGIST_REVIEW]: 'accent',
  [STUDY_STATUS.REPORT_GENERATED]: 'success',
  [STUDY_STATUS.FAILED]: 'danger',
};

function getDetailRoute(role, studyId) {
  const rolePath = role === 'admin' ? 'admin' : role;
  return `/${rolePath}/studies/${studyId}`;
}

function StudyCard({ study, currentUser, onDelete }) {
  const canDelete =
    currentUser.role === 'admin' || study.uploaderId === currentUser.email;

  return (
    <article className="study-card">
      <header className="study-card__header">
        <div className="study-card__primary">
          <h3 className="study-card__title">{study.fileName}</h3>
          <span className="study-card__modality">{study.modality}</span>
        </div>
        <Badge variant={STATUS_VARIANTS[study.status] || 'default'}>
          {study.status.replace(/_/g, ' ')}
        </Badge>
      </header>

      <div className="study-card__body">
        <div className="study-card__row">
          <strong>Patient:</strong>
          <span>{study.patientName}</span>
        </div>

        <div className="study-card__row">
          <strong>Uploaded by:</strong>
          <span>
            {study.uploaderName} ({study.uploaderRole})
          </span>
        </div>

        <div className="study-card__row">
          <strong>Size:</strong>
          <span>{formatFileSize(study.fileSize)}</span>
        </div>

        <div className="study-card__row">
          <strong>Created at:</strong>
          <span>{formatDateTime(study.createdAt)}</span>
        </div>

        {study.assignedRadiologistName && (
          <div className="study-card__row">
            <strong>Radiologist:</strong>
            <span>{study.assignedRadiologistName}</span>
          </div>
        )}

        {study.aiStatus && (
          <div className="study-card__row">
            <strong>AI status:</strong>
            <span>{study.aiStatus}</span>
          </div>
        )}

        {study.description && (
          <div className="study-card__row">
            <strong>Description:</strong>
            <span>{study.description}</span>
          </div>
        )}

        <div className="study-card__timeline">
          <StudyStatusTimeline status={study.status} compact />
        </div>
      </div>

      <div className="study-card__actions">
        <Link to={getDetailRoute(currentUser.role, study.id)}>
          <Button type="button" variant="secondary">View details</Button>
        </Link>

        {onDelete && canDelete && (
          <Button
            type="button"
            variant="danger"
            onClick={() => onDelete(study.id)}
          >
            Delete
          </Button>
        )}
      </div>
    </article>
  );
}

export default StudyCard;
