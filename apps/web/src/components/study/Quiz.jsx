import { useState } from 'react';
import { Button } from '../common';
import './Quiz.css';

// Quiz renders an interactive multiple-choice quiz. The user answers each
// question, then submits to see the score and a review of correct answers.
// The parent page can persist the score by passing onSubmitScore.
//
// Props:
// - questions: array of { id, question, options, answer } where answer is the index of the correct option.
// - onSubmitScore: function(score) called when the quiz is submitted.
// - existingScore: number | null so the UI can show a previous score.
function Quiz({ questions, onSubmitScore, existingScore }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  if (!questions || !questions.length) {
    return <p className="quiz__empty">No quiz questions available for this plan.</p>;
  }

  const handleOptionChange = (questionId, optionIndex) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = () => {
    if (submitted) return;
    let correct = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.answer) correct += 1;
    });
    const score = Math.round((correct / questions.length) * 100);
    setSubmitted(true);
    if (onSubmitScore) onSubmitScore(score);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="quiz">
      {existingScore !== null && existingScore !== undefined && (
        <div className="quiz__existing-score">Previous score: {existingScore}%</div>
      )}

      <ol className="quiz__list">
        {questions.map((q, index) => {
          const isCorrect = answers[q.id] === q.answer;
          const showResult = submitted && answers[q.id] !== undefined;
          return (
            <li key={q.id} className="quiz__question">
              <p className="quiz__question-text">
                <span>{index + 1}. </span>{q.question}
              </p>
              <ul className="quiz__options">
                {q.options.map((option, optionIndex) => {
                  const selected = answers[q.id] === optionIndex;
                  const correctOption = submitted && optionIndex === q.answer;
                  const wrongOption = showResult && selected && optionIndex !== q.answer;
                  return (
                    <li key={optionIndex}>
                      <label
                        className={`quiz__option ${selected ? 'quiz__option--selected' : ''} ${
                          correctOption ? 'quiz__option--correct' : ''
                        } ${wrongOption ? 'quiz__option--wrong' : ''}`}
                      >
                        <input
                          type="radio"
                          name={`question-${q.id}`}
                          value={optionIndex}
                          checked={selected}
                          onChange={() => handleOptionChange(q.id, optionIndex)}
                          disabled={submitted}
                        />
                        {option}
                      </label>
                    </li>
                  );
                })}
              </ul>
              {showResult && (
                <p className={isCorrect ? 'quiz__result--correct' : 'quiz__result--wrong'}>
                  {isCorrect ? 'Correct' : 'Incorrect'}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <div className="quiz__footer">
        <span className="quiz__progress">{answeredCount}/{questions.length} answered</span>
        {!submitted ? (
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={answeredCount < questions.length}
          >
            Submit quiz
          </Button>
        ) : (
          <Button variant="secondary" onClick={handleReset}>
            Retake
          </Button>
        )}
      </div>
    </div>
  );
}

export default Quiz;
