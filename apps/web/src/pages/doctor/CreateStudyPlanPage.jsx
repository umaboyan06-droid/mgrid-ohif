import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import usePageTitle from '../../hooks/usePageTitle';
import { generateStudyPlan } from '../../services/aiStudyService';
import { StudyPlanForm } from '../../components/study';
import { Card } from '../../components/common';
import './CreateStudyPlanPage.css';

// CreateStudyPlanPage is the form page for generating a new AI study plan.
// It uses StudyPlanForm and redirects to the detail view on success.
function CreateStudyPlanPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  usePageTitle('Generate study plan');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async ({ topic, difficulty }) => {
    setIsLoading(true);
    setError('');
    try {
      const plan = await generateStudyPlan(topic, difficulty, user);
      navigate(`/doctor/study/${plan.id}`);
    } catch (err) {
      setError(err.message || 'Failed to generate study plan.');
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard-page">
      <h1>Generate study plan</h1>
      <p className="dashboard-page__intro">
        Choose a topic and difficulty. The AI will build a personalized plan with flashcards and a quiz.
      </p>

      <Card className="create-study-plan-page__card" title="Plan settings">
        {error && <p className="data-error">{error}</p>}
        <StudyPlanForm onSubmit={handleSubmit} isLoading={isLoading} />
      </Card>
    </div>
  );
}

export default CreateStudyPlanPage;
