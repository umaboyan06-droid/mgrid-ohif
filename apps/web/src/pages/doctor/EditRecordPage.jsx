import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { getPatientsByDoctor } from '../../services/patientService';
import { getRecordById, updateRecord } from '../../services/recordService';
import { Card, Button, Spinner } from '../../components/common';
import RecordForm from '../../components/record/RecordForm';
import { ROUTES } from '../../utils/constants';
import './RecordEditorPage.css';

function EditRecordPage() {
  const { user } = useAuth();
  const { patientId, recordId } = useParams();
  const navigate = useNavigate();
  usePageTitle('Edit medical record');

  const { data: patients, isLoading: patientsLoading, error: patientsError } = useFetch(
    () => getPatientsByDoctor(user.email),
    [user.email],
  );

  const {
    data: record,
    isLoading: recordLoading,
    error: recordError,
  } = useFetch(() => getRecordById(recordId, user), [recordId, user.email]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const patient = patients?.find((p) => p.id === patientId);

  const handleSubmit = async (formData) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await updateRecord(recordId, formData, user);
      navigate(ROUTES.DOCTOR_PATIENT_RECORDS.replace(':patientId', patientId));
    } catch (err) {
      setSubmitError(err.message);
      setIsSubmitting(false);
    }
  };

  if (patientsLoading || recordLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (patientsError || recordError) {
    return <p className="data-error">{patientsError || recordError}</p>;
  }

  if (!patient || !record || record.patientId !== patientId) {
    return <p className="data-error">Record not found or not under your care.</p>;
  }

  const backPath = ROUTES.DOCTOR_PATIENT_RECORDS.replace(':patientId', patientId);

  return (
    <div className="dashboard-page">
      <h1>Edit medical record</h1>
      <p className="dashboard-page__intro">Editing {record.title} for {patient.fullName}.</p>

      <div className="records-actions">
        <Link to={backPath}>
          <Button variant="secondary">Cancel</Button>
        </Link>
      </div>

      <Card title="Record details">
        {submitError && <p className="form-error">{submitError}</p>}
        <RecordForm
          initialValues={{
            patientId: record.patientId,
            title: record.title,
            date: record.date,
            diagnosis: record.diagnosis,
            summary: record.summary,
            notes: record.notes,
          }}
          patients={[patient]}
          onSubmit={handleSubmit}
          onCancel={() => navigate(backPath)}
          isSubmitting={isSubmitting}
        />
      </Card>
    </div>
  );
}

export default EditRecordPage;
