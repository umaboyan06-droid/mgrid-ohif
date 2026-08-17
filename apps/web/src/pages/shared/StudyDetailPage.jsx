import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner } from '../../components/common';
import { StudyStatusTimeline, DicomGridViewer } from '../../components/dicom';
import {
  getStudyById,
  getRadiologists,
  assignRadiologist,
  submitRadiologistReport,
  formatFileSize,
} from '../../services/studyService';
import { formatDateTime } from '../../utils/formatDate';
import { STUDY_STATUS, ROUTES, ROLES } from '../../utils/constants';
import './StudyDetailPage.css';

function getListRoute(role) {
  switch (role) {
    case ROLES.ADMIN:
      return ROUTES.ADMIN_STUDIES;
    case ROLES.RADIOLOGIST:
      return ROUTES.RADIOLOGIST_STUDIES;
    case ROLES.DOCTOR:
      return ROUTES.DOCTOR_STUDIES;
    case ROLES.PATIENT:
    default:
      return ROUTES.PATIENT_STUDIES;
  }
}

function StudyDetailPage() {
  const { user } = useAuth();
  const { studyId } = useParams();
  const navigate = useNavigate();
  usePageTitle('Study details');

  const {
    data: study,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getStudyById(studyId, user), [studyId, user]);

  const { data: radiologists } = useFetch(() => getRadiologists(), []);

  const canReview =
    study &&
    (user.role === ROLES.RADIOLOGIST || user.role === ROLES.ADMIN) &&
    study.status === STUDY_STATUS.AI_COMPLETE &&
    (!study.assignedRadiologistId || study.assignedRadiologistId === user.email);

  const handleAssign = async (radiologistId) => {
    try {
      await assignRadiologist(studyId, radiologistId, user);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to assign radiologist.');
    }
  };

  const handleSubmitReport = async (report, notes) => {
    try {
      await submitRadiologistReport(studyId, { report, notes }, user);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to submit report.');
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (error || !study) {
    return (
      <div className="dashboard-page">
        <p className="data-error">{error || 'Study not found'}</p>
        <Button variant="secondary" onClick={() => navigate(getListRoute(user.role))}>
          Back to studies
        </Button>
      </div>
    );
  }

  return (
    <div className="dashboard-page study-detail-page">
      <div className="study-detail-page__header">
        <div>
          <h1>{study.fileName}</h1>
          <p className="dashboard-page__intro">
            Study lifecycle and details for {study.patientName}
          </p>
        </div>
        <Link to={getListRoute(user.role)}>
          <Button variant="secondary">Back to studies</Button>
        </Link>
      </div>

      <div className="study-detail-grid">
        <Card title="Lifecycle">
          <StudyStatusTimeline status={study.status} />
          <div className="study-detail-meta">
            <MetaRow label="Current status" value={study.status.replace(/_/g, ' ')} />
            <MetaRow label="Created" value={formatDateTime(study.createdAt)} />
            <MetaRow label="Queued" value={formatDateTime(study.queuedAt)} />
            <MetaRow label="AI processing started" value={formatDateTime(study.aiProcessingStartedAt)} />
            <MetaRow label="AI completed" value={formatDateTime(study.aiCompletedAt)} />
            <MetaRow label="Review started" value={formatDateTime(study.radiologistReviewStartedAt)} />
            <MetaRow label="Report generated" value={formatDateTime(study.reportGeneratedAt)} />
            <MetaRow label="Last updated" value={formatDateTime(study.updatedAt)} />
          </div>
        </Card>

        <Card title="Study images" className="study-detail-grid__images">
          <DicomGridViewer studyId={studyId} />
        </Card>

        <Card title="Study metadata">
          <div className="study-detail-meta">
            <MetaRow label="Patient" value={study.patientName} />
            <MetaRow label="Patient email" value={study.patientId} />
            <MetaRow label="Modality" value={study.modality} />
            <MetaRow label="File name" value={study.fileName} />
            <MetaRow label="File size" value={formatFileSize(study.fileSize)} />
            <MetaRow
              label="Uploader"
              value={`${study.uploaderName} (${study.uploaderRole})`}
            />
            <MetaRow
              label="Assigned radiologist"
              value={study.assignedRadiologistName || 'Unassigned'}
            />
            <MetaRow label="Description" value={study.description || '—'} />
          </div>
        </Card>

        <AiFindingsCard study={study} />

        <ReviewCard
          study={study}
          user={user}
          radiologists={radiologists || []}
          canReview={canReview}
          onAssign={handleAssign}
          onSubmitReport={handleSubmitReport}
        />
      </div>
    </div>
  );
}

function MetaRow({ label, value }) {
  if (!value || value === '—') {
    return null;
  }

  return (
    <div className="study-detail-meta__row">
      <strong>{label}:</strong>
      <span>{value}</span>
    </div>
  );
}

function AiFindingsCard({ study }) {
  const hasFindings =
    study.status === STUDY_STATUS.AI_COMPLETE ||
    study.status === STUDY_STATUS.RADIOLOGIST_REVIEW ||
    study.status === STUDY_STATUS.REPORT_GENERATED;

  if (!hasFindings) {
    return (
      <Card title="AI findings">
        <p>AI analysis is not yet complete.</p>
      </Card>
    );
  }

  return (
    <Card title="AI findings">
      <p className="study-detail-status">
        <strong>AI status:</strong> {study.aiStatus}
      </p>

      {study.aiFindings && study.aiFindings.length > 0 ? (
        <ul className="study-detail-findings">
          {study.aiFindings.map((finding) => (
            <li key={finding.label} className="study-detail-finding">
              <div className="study-detail-finding__label">{finding.label}</div>
              <div className="study-detail-finding__result">{finding.result}</div>
              <div className="study-detail-finding__confidence">
                Confidence: {(finding.confidence * 100).toFixed(0)}%
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No structured findings available.</p>
      )}
    </Card>
  );
}

function ReviewCard({ study, user, radiologists, canReview, onAssign, onSubmitReport }) {
  if (study.status === STUDY_STATUS.REPORT_GENERATED) {
    return (
      <Card title="Final radiologist report">
        <div className="study-detail-meta">
          <MetaRow
            label="Assigned radiologist"
            value={study.assignedRadiologistName}
          />
          <MetaRow
            label="Report generated"
            value={formatDateTime(study.reportGeneratedAt)}
          />
        </div>
        <div className="study-detail-report">
          <strong>Report:</strong>
          <p>{study.radiologistReport}</p>
        </div>
        {study.radiologistNotes && (
          <div className="study-detail-report">
            <strong>Notes:</strong>
            <p>{study.radiologistNotes}</p>
          </div>
        )}
      </Card>
    );
  }

  if (study.status === STUDY_STATUS.RADIOLOGIST_REVIEW) {
    return (
      <Card title="Radiologist review">
        <p>Study is under radiologist review.</p>
      </Card>
    );
  }

  if (study.status === STUDY_STATUS.AI_COMPLETE) {
    return (
      <Card title="Radiologist review">
        {!study.assignedRadiologistId && user.role === ROLES.ADMIN && (
          <div className="study-detail-assign">
            <p>Assign a radiologist to review this study.</p>
            <div className="study-detail-radiologist-list">
              {radiologists.map((radiologist) => (
                <Button
                  key={radiologist.id}
                  type="button"
                  variant="secondary"
                  onClick={() => onAssign(radiologist.id)}
                >
                  Assign {radiologist.fullName}
                </Button>
              ))}
            </div>
          </div>
        )}

        {!study.assignedRadiologistId && user.role === ROLES.RADIOLOGIST && (
          <p>Waiting for admin to assign this study.</p>
        )}

        {study.assignedRadiologistId && study.assignedRadiologistId !== user.email && (
          <p>Assigned to {study.assignedRadiologistName}.</p>
        )}

        {canReview && (
          <ReviewForm onSubmit={onSubmitReport} />
        )}
      </Card>
    );
  }

  return (
    <Card title="Radiologist review">
      <p>Radiologist review will be available after AI analysis is complete.</p>
    </Card>
  );
}

function ReviewForm({ onSubmit }) {
  const [report, setReport] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    await onSubmit(report, notes);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="study-detail-review-form">
      <div className="input-field">
        <label htmlFor="report" className="input-field__label">
          Final report
        </label>
        <textarea
          id="report"
          value={report}
          onChange={(event) => setReport(event.target.value)}
          className="input-field__input"
          rows={5}
          placeholder="Enter the final radiologist report"
          required
          disabled={isSubmitting}
        />
      </div>

      <div className="input-field">
        <label htmlFor="notes" className="input-field__label">
          Additional notes (optional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="input-field__input"
          rows={3}
          placeholder="Any additional notes"
          disabled={isSubmitting}
        />
      </div>

      <Button type="submit" disabled={isSubmitting || !report.trim()}>
        {isSubmitting ? 'Submitting...' : 'Submit final report'}
      </Button>
    </form>
  );
}

export default StudyDetailPage;
