import { useState } from 'react';
import { Button } from '../common';
import { getSupportedTopics, getDifficulties } from '../../services/aiStudyService';
import './StudyPlanForm.css';

// StudyPlanForm lets the doctor choose a medical topic and difficulty level,
// then generate an AI study plan. It validates that a topic is selected and
// shows a small description of the chosen topic.
//
// Props:
// - onSubmit: async function({ topic, difficulty }) called when the form is valid.
// - isLoading: boolean to disable the submit button.
function StudyPlanForm({ onSubmit, isLoading }) {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [error, setError] = useState('');

  const topics = getSupportedTopics();
  const difficulties = getDifficulties();
  const selectedTopic = topics.find((t) => t.key === topic);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!topic) {
      setError('Please select a topic.');
      return;
    }
    onSubmit({ topic, difficulty });
  };

  return (
    <form className="study-plan-form" onSubmit={handleSubmit}>
      <div className="study-plan-form__field">
        <label htmlFor="study-topic">Topic</label>
        <select
          id="study-topic"
          className="study-plan-form__select"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={isLoading}
        >
          <option value="">Select a topic...</option>
          {topics.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {selectedTopic && (
        <p className="study-plan-form__topic-description">{selectedTopic.description}</p>
      )}

      <div className="study-plan-form__field">
        <label htmlFor="study-difficulty">Difficulty</label>
        <select
          id="study-difficulty"
          className="study-plan-form__select"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          disabled={isLoading}
        >
          {difficulties.map((d) => (
            <option key={d} value={d}>
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="study-plan-form__error">{error}</p>}

      <Button type="submit" variant="primary" disabled={isLoading}>
        {isLoading ? 'Generating plan...' : 'Generate study plan'}
      </Button>
    </form>
  );
}

export default StudyPlanForm;
