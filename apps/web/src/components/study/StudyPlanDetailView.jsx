import './StudyPlanDetailView.css';

// StudyPlanDetailView shows the read-only metadata and study item checklist
// for a study plan. It is used inside the detail page alongside flashcards,
// quiz, and notes.
//
// Props:
// - plan: the study plan object.
// - onToggleItem: function(itemId, completed) called when a checkbox changes.
function StudyPlanDetailView({ plan, onToggleItem }) {
  return (
    <div className="study-plan-detail-view">
      <p className="study-plan-detail-view__description">{plan.description}</p>

      <h3 className="study-plan-detail-view__section-title">Study topics</h3>
      <ul className="study-plan-detail-view__items">
        {plan.items.map((item) => (
          <li key={item.id} className="study-plan-detail-view__item">
            <label className="study-plan-detail-view__item-label">
              <input
                type="checkbox"
                checked={item.completed}
                onChange={(e) => onToggleItem(item.id, e.target.checked)}
              />
              <div>
                <strong>{item.title}</strong>
                <p>{item.resource}</p>
              </div>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default StudyPlanDetailView;
