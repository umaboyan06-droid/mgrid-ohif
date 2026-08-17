import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { getPatientsByDoctor } from '../../services/patientService';
import { createRecord } from '../../services/recordService';
import { Card, Button, Spinner } from '../../components/common';
import RecordForm from '../../components/record/RecordForm';
import { ROUTES } from '../../utils/constants';
import './RecordEditorPage.css';

function CreateRecordPage() {
  const { user } = useAuth();
  const { patientId } = useParams();
  const navigate = useNavigate();
  usePageTitle('Add medical record');

  const { data: patients, isLoading, error } = useFetch(
    () => getPatientsByDoctor(user.email),
    [user.email],
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const patient = patients?.find((p) => p.id === patientId);

  const handleSubmit = async (formData) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await createRecord(formData, user);
      navigate(ROUTES.DOCTOR_PATIENT_RECORDS.replace(':patientId', patientId));
    } catch (err) {
      setSubmitError(err.message);
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return <p className="data-error">{error}</p>;
  }

  if (!patient) {
    return <p className="data-error">Patient not found or not under your care.</p>;
  }

  const backPath = ROUTES.DOCTOR_PATIENT_RECORDS.replace(':patientId', patientId);

  return (
    <div className="dashboard-page">
      <h1>Add medical record</h1>
      <p className="dashboard-page__intro">Creating a record for {patient.fullName}.</p>

      <div className="records-actions">
        <Link to={backPath}>
          <Button variant="secondary">Cancel</Button>
        </Link>
      </div>

      <Card title="Record details">
        {submitError && <p className="form-error">{submitError}</p>}
        <RecordForm
          initialValues={{ patientId: patient.id, date: new Date().toISOString().slice(0, 16) }}
          patients={[patient]}
          onSubmit={handleSubmit}
          onCancel={() => navigate(backPath)}
          isSubmitting={isSubmitting}
        />
      </Card>
    </div>
  );
}

export default CreateRecordPage;
