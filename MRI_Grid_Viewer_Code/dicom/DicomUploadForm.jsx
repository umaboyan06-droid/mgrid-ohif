import { useState } from 'react';
import { Button, InputField } from '../../components/common';
import { ROLES } from '../../utils/constants';
import { uploadStudy } from '../../services/studyService';
import './DicomUploadForm.css';

// A single reusable DICOM upload form used by every role.
// The form adapts to the logged-in user: patients can only upload for themselves,
// while doctors, radiologists, and admins can select a patient from a dropdown.
function DicomUploadForm({
  currentUser,
  patients = [],
  onUpload,
}) {
  const isPatient = currentUser.role === ROLES.PATIENT;

  const [form, setForm] = useState({
    patientId: isPatient ? currentUser.id : '',
    patientName: isPatient ? currentUser.fullName : '',
    modality: '',
    description: '',
    file: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    if (name === 'file') {
      setForm((previous) => ({ ...previous, file: files[0] || null }));
      setError(null);
      return;
    }

    if (name === 'patientId' && !isPatient) {
      const selected = patients.find((patient) => patient.id === value);
      setForm((previous) => ({
        ...previous,
        patientId: value,
        patientName: selected ? selected.fullName : '',
      }));
      setError(null);
      return;
    }

    setForm((previous) => ({ ...previous, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!form.file) {
      setError('Please select a DICOM file to upload.');
      return;
    }

    if (!form.patientId || !form.patientName) {
      setError('Please select a patient.');
      return;
    }

    if (!form.modality.trim()) {
      setError('Modality is required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const study = await uploadStudy(
        {
          file: form.file,
          patientId: form.patientId,
          patientName: form.patientName,
          modality: form.modality,
          description: form.description,
        },
        currentUser,
      );

      setForm({
        patientId: isPatient ? currentUser.id : '',
        patientName: isPatient ? currentUser.fullName : '',
        modality: '',
        description: '',
        file: null,
      });

      // Reset the file input so the same file can be selected again if needed.
      const fileInput = document.getElementById('dicom-file');
      if (fileInput) {
        fileInput.value = '';
      }

      onUpload(study);
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="dicom-upload-form" onSubmit={handleSubmit}>
      {!isPatient && (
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
            disabled={isSubmitting}
            required
          >
            <option value="">Select a patient...</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.fullName} ({patient.email})
              </option>
            ))}
          </select>
        </div>
      )}

      {isPatient && (
        <InputField
          label="Patient"
          id="patientName"
          name="patientName"
          value={form.patientName}
          onChange={() => {}}
          disabled
        />
      )}

      <InputField
        label="Modality"
        id="modality"
        name="modality"
        value={form.modality}
        onChange={handleChange}
        placeholder="e.g. CT, MR, XR, US"
        required
      />

      <div className="input-field">
        <label htmlFor="description" className="input-field__label">
          Description (optional)
        </label>
        <textarea
          id="description"
          name="description"
          value={form.description}
          onChange={handleChange}
          className="input-field__input"
          rows={3}
          placeholder="Brief study description"
          disabled={isSubmitting}
        />
      </div>

      <div className="input-field">
        <label htmlFor="dicom-file" className="input-field__label">
          DICOM file
        </label>
        <input
          id="dicom-file"
          name="file"
          type="file"
          accept=".dcm,.dicom,application/dicom"
          onChange={handleChange}
          className="input-field__input"
          disabled={isSubmitting}
          required
        />
        {form.file && (
          <span className="dicom-upload-form__file">
            {form.file.name} ({(form.file.size / 1024).toFixed(1)} KB)
          </span>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Uploading...' : 'Upload DICOM study'}
      </Button>
    </form>
  );
}

export default DicomUploadForm;
