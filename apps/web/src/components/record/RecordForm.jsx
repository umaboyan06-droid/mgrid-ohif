import { useState, useEffect } from 'react';
import { Button, InputField } from '../../components/common';
import { toDateTimeLocal } from '../../utils/formatDate';
import './RecordForm.css';

// RecordForm is a controlled form shared by the create and edit record pages.
// It keeps form state local and only calls onSubmit when the user saves.
function RecordForm({ initialValues, patients, onSubmit, onCancel, isSubmitting }) {
  const [form, setForm] = useState({
    patientId: '',
    title: '',
    date: '',
    diagnosis: '',
    summary: '',
    notes: '',
    ...initialValues,
  });
  const [formError, setFormError] = useState(null);

  // If initialValues change (e.g. record finishes loading), merge them in.
  useEffect(() => {
    setForm((previous) => ({ ...previous, ...initialValues }));
  }, [initialValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setFormError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.date || !form.summary.trim()) {
      setFormError('Title, date, and summary are required.');
      return;
    }

    if (!form.patientId) {
      setFormError('Please select a patient.');
      return;
    }

    onSubmit({
      patientId: form.patientId,
      title: form.title.trim(),
      date: form.date,
      diagnosis: form.diagnosis.trim(),
      summary: form.summary.trim(),
      notes: form.notes.trim(),
    });
  };

  const dateValue = form.date ? toDateTimeLocal(form.date) : '';

  return (
    <form onSubmit={handleSubmit} className="record-form">
      {patients && (
        <div className="input-field">
          <label htmlFor="patientId" className="input-field__label">
            Patient
          </label>
          <select
            id="patientId"
            name="patientId"
            value={form.patientId}
            onChange={handleChange}
            className="input-field__input"
            disabled={isSubmitting || patients.length === 0}
            required
          >
            <option value="">Select a patient...</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.fullName}
              </option>
            ))}
          </select>
          {patients.length === 0 && (
            <span className="input-field__error">
              You need a confirmed appointment with a patient before creating a record.
            </span>
          )}
        </div>
      )}

      <InputField
        label="Record title"
        id="title"
        name="title"
        value={form.title}
        onChange={handleChange}
        placeholder="e.g. Blood test results"
        required
      />

      <div className="input-field">
        <label htmlFor="date" className="input-field__label">
          Record date
        </label>
        <input
          id="date"
          name="date"
          type="datetime-local"
          value={dateValue}
          onChange={handleChange}
          className="input-field__input"
          required
          disabled={isSubmitting}
        />
      </div>

      <InputField
        label="Diagnosis (optional)"
        id="diagnosis"
        name="diagnosis"
        value={form.diagnosis}
        onChange={handleChange}
        placeholder="e.g. Hypertension"
      />

      <div className="input-field">
        <label htmlFor="summary" className="input-field__label">
          Summary
        </label>
        <textarea
          id="summary"
          name="summary"
          value={form.summary}
          onChange={handleChange}
          className="input-field__input"
          rows={4}
          placeholder="Brief summary of the visit or finding"
          required
          disabled={isSubmitting}
        />
      </div>

      <div className="input-field">
        <label htmlFor="notes" className="input-field__label">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          value={form.notes}
          onChange={handleChange}
          className="input-field__input"
          rows={3}
          placeholder="Additional notes, follow-up instructions, etc."
          disabled={isSubmitting}
        />
      </div>

      {formError && <p className="form-error">{formError}</p>}

      <div className="record-form__actions">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save record'}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export default RecordForm;
