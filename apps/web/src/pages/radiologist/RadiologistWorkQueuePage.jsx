import { useMemo, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner, Badge } from '../../components/common';
import { acceptStudyAssignment, rejectStudyAssignment, getRadiologistWorklist, submitRadiologistReportFromQueue, saveReportDraft } from '../../services/radiologistService';
import { formatDateTime } from '../../utils/formatDate';
import './RadiologistWorkQueuePage.css';

const PAGE_TITLE = 'Radiologist work queue';

const QUEUE_TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

function mapQueueTab(study) {
  if (study.status === 'report_generated' || (study.status === 'failed' && study.assignmentStatus === 'ACCEPTED')) {
    return 'COMPLETED';
  }
  if (study.status === 'radiologist_accepted' || study.assignmentStatus === 'ACCEPTED') {
    return 'ACCEPTED';
  }
  if (study.status === 'radiologist_review' && study.assignmentStatus === 'PENDING') {
    return 'PENDING';
  }
  if (['ai_processing', 'ai_complete', 'queued'].includes(study.status) && study.assignmentStatus === 'PENDING') {
    return 'PENDING';
  }
  if (study.status === 'radiologist_review' && study.assignmentStatus === 'ACCEPTED') {
    return 'IN_PROGRESS';
  }
  return 'PENDING';
}

function statusBadgeVariant(status) {
  switch (status) {
    case 'PENDING': return 'warning';
    case 'ACCEPTED': return 'success';
    case 'IN_PROGRESS': return 'info';
    case 'COMPLETED': return 'default';
    default: return 'default';
  }
}

function RadiologistWorkQueuePage() {
  const { user } = useAuth();
  usePageTitle(PAGE_TITLE);

  const {
    data: studies,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getRadiologistWorklist(user), [user]);

  const grouped = useMemo(() => {
    const result = { PENDING: [], ACCEPTED: [], IN_PROGRESS: [], COMPLETED: [] };
    if (!studies) return result;
    for (const study of studies) {
      const tab = mapQueueTab(study);
      result[tab].push(study);
    }
    return result;
  }, [studies]);

  const handleAccept = async (studyId) => {
    try {
      await acceptStudyAssignment(studyId, user);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to accept assignment.');
    }
  };

  const handleReject = async (studyId) => {
    const reason = window.prompt('Enter a reason for rejecting this assignment (optional):') || undefined;
    if (reason === null) return;
    try {
      await rejectStudyAssignment(studyId, reason, user);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to reject assignment.');
    }
  };

  return (
    <div className="dashboard-page work-queue-page">
      <h1>Radiologist work queue</h1>
      <p className="dashboard-page__intro">
        Review, accept, and manage assigned imaging studies.
      </p>

      {isLoading ? (
        <div className="page-loading">
          <Spinner />
        </div>
      ) : error ? (
        <p className="data-error">{error}</p>
      ) : (
        <div className="work-queue-grid">
          {QUEUE_TABS.map((tab) => (
            <Card key={tab.key} title={`${tab.label} (${grouped[tab.key].length})`}>
              {grouped[tab.key].length === 0 ? (
                <p className="work-queue__empty">No studies in this section.</p>
              ) : (
                <ul className="work-queue__list">
                  {grouped[tab.key].map((study) => (
                    <li key={study.id} className="work-queue__item">
                      <div className="work-queue__item-header">
                        <div>
                          <strong className="work-queue__patient">{study.patientName || 'Unknown patient'}</strong>
                          <span className="work-queue__meta">
                            {study.modality} • {study.fileName} • {formatDateTime(study.createdAt)}
                          </span>
                        </div>
                        <Badge variant={statusBadgeVariant(tab.key)}>{tab.label}</Badge>
                      </div>

                      <div className="work-queue__item-body">
                        <p><strong>Status:</strong> {study.status}</p>
                        <p><strong>Assignment:</strong> {study.assignmentStatus || 'PENDING'}</p>
                        {study.assignmentAcceptedAt && (
                          <p><strong>Accepted:</strong> {formatDateTime(study.assignmentAcceptedAt)}</p>
                        )}
                        {study.assignmentRejectedAt && (
                          <p><strong>Rejected:</strong> {formatDateTime(study.assignmentRejectedAt)}</p>
                        )}
                        {study.description && <p className="work-queue__description">{study.description}</p>}
                      </div>

                      <div className="work-queue__item-actions">
                        {tab.key === 'PENDING' && (
                          <>
                            <Button variant="primary" onClick={() => handleAccept(study.id)}>
                              Accept
                            </Button>
                            <Button variant="danger" onClick={() => handleReject(study.id)}>
                              Reject
                            </Button>
                          </>
                        )}
                        {tab.key === 'ACCEPTED' && (
                          <Button variant="primary" onClick={() => window.open(`/studies/${study.id}/viewer`, '_blank')}>
                            Open viewer
                          </Button>
                        )}
                        {tab.key === 'IN_PROGRESS' && (
                          <ReportEditor study={study} user={user} onSubmitted={refetch} />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportEditor({ study, user, onSubmitted }) {
  const [findings, setFindings] = useState(study.radiologistReportFindings || '');
  const [notes, setNotes] = useState(study.radiologistReportNotes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setDraftSaved(false);
    try {
      await saveReportDraft(study.id, { findings, notes }, user);
      setDraftSaved(true);
    } catch (err) {
      alert(err.message || 'Failed to save draft.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!findings.trim()) {
      alert('Findings are required before submitting.');
      return;
    }
    setIsSubmitting(true);
    try {
      await submitRadiologistReportFromQueue(study.id, { findings, notes }, user);
      onSubmitted();
    } catch (err) {
      alert(err.message || 'Failed to submit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="work-queue__report-editor">
      <div className="input-field">
        <label htmlFor={`findings-${study.id}`} className="input-field__label">Findings</label>
        <textarea
          id={`findings-${study.id}`}
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
          className="input-field__input"
          rows={4}
          placeholder="Enter radiologist findings"
          disabled={isSubmitting}
        />
      </div>
      <div className="input-field">
        <label htmlFor={`notes-${study.id}`} className="input-field__label">Notes (optional)</label>
        <textarea
          id={`notes-${study.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="input-field__input"
          rows={2}
          placeholder="Additional notes"
          disabled={isSubmitting}
        />
      </div>
      <div className="work-queue__report-editor-actions">
        <Button variant="secondary" onClick={handleSaveDraft} disabled={isSaving || isSubmitting}>
          {isSaving ? 'Saving...' : 'Save draft'}
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting || !findings.trim()}>
          {isSubmitting ? 'Submitting...' : 'Submit final report'}
        </Button>
      </div>
      {draftSaved && <p className="work-queue__draft-saved">Draft saved successfully.</p>}
    </div>
  );
}

export default RadiologistWorkQueuePage;
