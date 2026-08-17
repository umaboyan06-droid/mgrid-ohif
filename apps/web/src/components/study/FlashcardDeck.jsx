import { useState } from 'react';
import { Button } from '../common';
import './FlashcardDeck.css';

// FlashcardDeck renders an interactive deck of flip cards.
// The user clicks to reveal the answer, then moves to the next card.
//
// Props:
// - flashcards: array of { id, question, answer }.
function FlashcardDeck({ flashcards }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (!flashcards || !flashcards.length) {
    return <p className="flashcard-deck__empty">No flashcards available for this plan.</p>;
  }

  const current = flashcards[index];

  const handleNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handlePrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  return (
    <div className="flashcard-deck">
      <div className="flashcard-deck__header">
        <span className="flashcard-deck__counter">
          Card {index + 1} of {flashcards.length}
        </span>
      </div>

      <button
        type="button"
        className={`flashcard-deck__card ${flipped ? 'flashcard-deck__card--flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label="Flip flashcard"
      >
        <div className="flashcard-deck__card-face flashcard-deck__card-face--front">
          <strong>Question</strong>
          <p>{current.question}</p>
          <span className="flashcard-deck__hint">Click to reveal answer</span>
        </div>
        <div className="flashcard-deck__card-face flashcard-deck__card-face--back">
          <strong>Answer</strong>
          <p>{current.answer}</p>
        </div>
      </button>

      <div className="flashcard-deck__controls">
        <Button type="button" variant="secondary" onClick={handlePrev}>
          Previous
        </Button>
        <Button type="button" variant="primary" onClick={handleNext}>
          Next
        </Button>
      </div>
    </div>
  );
}

export default FlashcardDeck;
