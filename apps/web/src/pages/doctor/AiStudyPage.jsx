import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { getStudyPlans, deleteStudyPlan } from '../../services/aiStudyService';
import { StudyPlanCard } from '../../components/study';
import { Button, Spinner } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import './AiStudyPage.css';

// AiStudyPage is the doctor's dashboard for AI-generated study plans.
// It lists every plan the doctor has created, lets them delete a plan,
// and links to the form for creating a new one.
function AiStudyPage() {
  const { user } = useAuth();
  usePageTitle('AI Study');

  const { data: plans, isLoading, error, refetch } = useFetch(() => getStudyPlans(user), [user]);
  const [deleteError, setDeleteError] = useState('');

  const handleDelete = async (planId) => {
    if (!window.confirm('Are you sure you want to delete this study plan?')) return;
    setDeleteError('');
    try {
      await deleteStudyPlan(planId, user);
      refetch();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete plan.');
    }
  };

  return (
    <div className="dashboard-page ai-study-page">
      <div className="ai-study-page__header">
        <div>
          <h1>AI Study Management</h1>
          <p className="dashboard-page__intro">
            Generate personalized study plans, flashcards, and quizzes to stay sharp.
          </p>
        </div>
        <Link to={ROUTES.DOCTOR_NEW_STUDY_PLAN}>
          <Button variant="primary">Generate plan</Button>
        </Link>
      </div>

      {deleteError && <p className="data-error">{deleteError}</p>}

      {isLoading && <Spinner />}
      {error && <p className="data-error">{error}</p>}

      {!isLoading && !error && (
        <div className="dashboard-grid">
          {plans && plans.length > 0 ? (
            plans.map((plan) => (
              <StudyPlanCard
                key={plan.id}
                plan={plan}
                detailRoute={(id) => `/doctor/study/${id}`}
                onDelete={handleDelete}
              />
            ))
          ) : (
            <div className="ai-study-page__empty">
              <p>No study plans yet.</p>
              <Link to={ROUTES.DOCTOR_NEW_STUDY_PLAN}>
                <Button variant="primary">Create your first plan</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AiStudyPage;
