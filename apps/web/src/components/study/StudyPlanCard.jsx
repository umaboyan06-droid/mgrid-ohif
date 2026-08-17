import { Link } from 'react-router-dom';
import { Card, Badge, Button } from '../common';
import { formatDateTime } from '../../utils/formatDate';
import './StudyPlanCard.css';

// StudyPlanCard is a reusable summary card for a generated study plan.
// It is used on the AI Study dashboard to list all plans owned by the doctor.
//
// Props:
// - plan: the study plan object from aiStudyService.
// - onDelete: optional callback to delete the plan.
// - detailRoute: URL pattern or function that returns the detail page path.
function StudyPlanCard({ plan, onDelete, detailRoute }) {
  const completedItems = plan.items.filter((item) => item.completed).length;
  const totalItems = plan.items.length;
  const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const detailPath = typeof detailRoute === 'function' ? detailRoute(plan.id) : detailRoute;

  return (
    <Card className="study-plan-card" title={plan.topicTitle}>
      <div className="study-plan-card__meta">
        <Badge variant={plan.difficulty}>{plan.difficulty}</Badge>
        <span className="study-plan-card__date">{formatDateTime(plan.createdAt)}</span>
      </div>

      <p className="study-plan-card__description">{plan.description}</p>

      <div className="study-plan-card__stats">
        <span>{completedItems}/{totalItems} topics completed</span>
        <span className="study-plan-card__progress">{progress}%</span>
      </div>

      <div className="study-plan-card__progress-bar">
        <div
          className="study-plan-card__progress-bar-fill"
          style={{ width: `${progress}%` }}
          aria-label={`${progress}% complete`}
        />
      </div>

      <div className="study-plan-card__actions">
        <Link to={detailPath}>
          <Button variant="primary">Study</Button>
        </Link>
        {onDelete && (
          <Button variant="danger" onClick={() => onDelete(plan.id)}>
            Delete
          </Button>
        )}
      </div>
    </Card>
  );
}

export default StudyPlanCard;
