import { useState } from 'react';
import { Button } from '../common';
import './NotesEditor.css';

// NotesEditor is a simple controlled textarea for free-form study notes.
// It is used on the study plan detail page so the doctor can jot down
// reflections while studying.
//
// Props:
// - notes: current note text.
// - onSave: function(text) called when the user clicks Save.
// - isLoading: boolean.
function NotesEditor({ notes, onSave, isLoading }) {
  const [value, setValue] = useState(notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(value);
  };

  return (
    <form className="notes-editor" onSubmit={handleSubmit}>
      <label htmlFor="study-notes" className="notes-editor__label">
        Study notes
      </label>
      <textarea
        id="study-notes"
        className="notes-editor__textarea"
        rows={6}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Write your notes, mnemonics, or questions here..."
        disabled={isLoading}
      />
      <Button type="submit" variant="secondary" disabled={isLoading}>
        {isLoading ? 'Saving...' : 'Save notes'}
      </Button>
    </form>
  );
}

export default NotesEditor;
