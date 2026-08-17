import { STUDY_STATUS } from '../../utils/constants';
import './StudyStatusTimeline.css';

const LIFECYCLE_STEPS = [
  { key: STUDY_STATUS.CREATED, label: 'Study Created' },
  { key: STUDY_STATUS.QUEUED, label: 'Study Queued' },
  { key: STUDY_STATUS.AI_PROCESSING, label: 'AI Processing' },
  { key: STUDY_STATUS.AI_COMPLETE, label: 'AI Analysis Complete' },
  { key: STUDY_STATUS.RADIOLOGIST_REVIEW, label: 'Radiologist Review' },
  { key: STUDY_STATUS.REPORT_GENERATED, label: 'Final Report Generated' },
];

function StudyStatusTimeline({ status, compact = false }) {
  const currentIndex = LIFECYCLE_STEPS.findIndex((step) => step.key === status);
  const failed = status === STUDY_STATUS.FAILED;

  return (
    <ol className={`study-timeline ${compact ? 'study-timeline--compact' : ''}`}>
      {LIFECYCLE_STEPS.map((step, index) => {
        let state = 'pending';
        if (failed) {
          state = 'pending';
        } else if (index < currentIndex) {
          state = 'completed';
        } else if (index === currentIndex) {
          state = 'active';
        }

        return (
          <li
            key={step.key}
            className={`study-timeline__step study-timeline__step--${state}`}
            aria-current={state === 'active' ? 'step' : undefined}
          >
            <span className="study-timeline__dot" />
            <span className="study-timeline__label">{step.label}</span>
          </li>
        );
      })}

      {failed && (
        <li
          className="study-timeline__step study-timeline__step--failed"
          aria-current="step"
        >
          <span className="study-timeline__dot" />
          <span className="study-timeline__label">Failed</span>
        </li>
      )}
    </ol>
  );
}

export default StudyStatusTimeline;
