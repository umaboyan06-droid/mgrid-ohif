import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import {
  getStudyPlanById,
  updateStudyPlan,
} from '../../services/aiStudyService';
import {
  StudyPlanDetailView,
  FlashcardDeck,
  Quiz,
  NotesEditor,
} from '../../components/study';
import { Spinner, Badge } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import './StudyPlanDetailPage.css';

// StudyPlanDetailPage is the study workspace. It shows the plan outline,
// interactive flashcards, a quiz, and a notes editor. All mutations are
// persisted through the aiStudyService and refetched so the UI stays consistent.
function StudyPlanDetailPage() {
  const { planId } = useParams();
  const { user } = useAuth();
  usePageTitle('Study plan');

  const { data: plan, isLoading, error, refetch } = useFetch(
    () => getStudyPlanById(planId, user),
    [planId, user]
  );
  const [mutationError, setMutationError] = useState('');

  const handleToggleItem = async (itemId, completed) => {
    if (!plan) return;
    setMutationError('');
    const updatedItems = plan.items.map((item) =>
      item.id === itemId ? { ...item, completed } : item
    );
    try {
      await updateStudyPlan(plan.id, { items: updatedItems }, user);
      refetch();
    } catch (err) {
      setMutationError(err.message || 'Failed to update progress.');
    }
  };

  const handleSubmitScore = async (score) => {
    if (!plan) return;
    setMutationError('');
    try {
      await updateStudyPlan(plan.id, { score }, user);
      refetch();
    } catch (err) {
      setMutationError(err.message || 'Failed to save score.');
    }
  };

  const handleSaveNotes = async (notes) => {
    if (!plan) return;
    setMutationError('');
    try {
      await updateStudyPlan(plan.id, { notes }, user);
      refetch();
    } catch (err) {
      setMutationError(err.message || 'Failed to save notes.');
    }
  };

  if (isLoading) return <Spinner />;
  if (error) return <p className="data-error">{error}</p>;
  if (!plan) return <p className="data-error">Plan not found.</p>;

  const completedItems = plan.items.filter((item) => item.completed).length;
  const progress = plan.items.length > 0 ? Math.round((completedItems / plan.items.length) * 100) : 0;

  return (
    <div className="dashboard-page study-plan-detail-page">
      <div className="study-plan-detail-page__header">
        <div>
          <Link to={ROUTES.DOCTOR_STUDY} className="study-plan-detail-page__back">
            ← Back to AI Study
          </Link>
          <h1>{plan.topicTitle}</h1>
          <div className="study-plan-detail-page__meta">
            <Badge variant={plan.difficulty}>{plan.difficulty}</Badge>
            <span>Progress: {progress}%</span>
            <span>Created {formatDateTime(plan.createdAt)}</span>
          </div>
        </div>
      </div>

      {plan.score !== null && plan.score !== undefined && (
        <div className="study-plan-detail-page__score">
          Best quiz score: <strong>{plan.score}%</strong>
        </div>
      )}

      {mutationError && <p className="data-error">{mutationError}</p>}

      <div className="study-plan-detail-page__tabs">
        <section className="study-plan-detail-page__section">
          <h2>Plan outline</h2>
          <StudyPlanDetailView plan={plan} onToggleItem={handleToggleItem} />
        </section>

        <section className="study-plan-detail-page__section">
          <h2>Flashcards</h2>
          <FlashcardDeck flashcards={plan.flashcards} />
        </section>

        <section className="study-plan-detail-page__section">
          <h2>Quiz</h2>
          <Quiz
            questions={plan.quiz}
            onSubmitScore={handleSubmitScore}
            existingScore={plan.score}
          />
        </section>

        <section className="study-plan-detail-page__section">
          <h2>Notes</h2>
          <NotesEditor notes={plan.notes} onSave={handleSaveNotes} isLoading={false} />
        </section>
      </div>
    </div>
  );
}

export default StudyPlanDetailPage;
