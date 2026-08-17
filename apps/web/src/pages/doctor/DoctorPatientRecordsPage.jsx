import { Link, useParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { getPatientsByDoctor } from '../../services/patientService';
import { getRecordsByPatient } from '../../services/recordService';
import { Card, Button, Spinner } from '../../components/common';
import RecordCard from '../../components/record/RecordCard';
import { ROUTES } from '../../utils/constants';
import './DoctorPatientRecordsPage.css';

function DoctorPatientRecordsPage() {
  const { user } = useAuth();
  const { patientId } = useParams();
  usePageTitle('Patient records');

  const {
    data: patient,
    isLoading: patientLoading,
    error: patientError,
  } = useFetch(() => getPatientByEmail(user.email, patientId), [user.email, patientId]);

  const {
    data: records,
    isLoading: recordsLoading,
    error: recordsError,
  } = useFetch(() => getRecordsByPatient(patientId, user), [patientId, user.email]);

  if (patientLoading || recordsLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (patientError || recordsError) {
    return <p className="data-error">{patientError || recordsError}</p>;
  }

  if (!patient) {
    return <p className="data-error">Patient not found or not under your care.</p>;
  }

  const newRecordPath = ROUTES.DOCTOR_NEW_RECORD.replace(':patientId', patient.id);

  return (
    <div className="dashboard-page">
      <h1>Records for {patient.fullName}</h1>
      <p className="dashboard-page__intro">View and manage this patient&apos;s medical records.</p>

      <div className="records-actions">
        <Link to={ROUTES.DOCTOR_RECORDS}>
          <Button variant="secondary">Back to patients</Button>
        </Link>
        <Link to={newRecordPath}>
          <Button>Add record</Button>
        </Link>
      </div>

      <Card title="Medical records">
        {records.length === 0 ? (
          <div className="empty-state">
            <p>No records for this patient yet.</p>
            <Link to={newRecordPath}>
              <Button variant="secondary">Add first record</Button>
            </Link>
          </div>
        ) : (
          <ul className="record-list">
            {records.map((record) => (
              <li key={record.id}>
                <RecordCard record={record} showPatient={false}>
                  <Link
                    to={ROUTES.DOCTOR_EDIT_RECORD.replace(':patientId', patient.id).replace(
                      ':recordId',
                      record.id,
                    )}
                  >
                    <Button variant="secondary">Edit</Button>
                  </Link>
                </RecordCard>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

async function getPatientByEmail(doctorId, patientId) {
  const patients = await getPatientsByDoctor(doctorId);
  return patients.find((p) => p.id === patientId) || null;
}

export default DoctorPatientRecordsPage;
