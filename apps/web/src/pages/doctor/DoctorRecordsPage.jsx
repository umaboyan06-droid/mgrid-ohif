import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { getPatientsByDoctor } from '../../services/patientService';
import { Card, Button, Spinner } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import './DoctorRecordsPage.css';

function DoctorRecordsPage() {
  const { user } = useAuth();
  usePageTitle('My patients');

  const { data: patients, isLoading, error } = useFetch(
    () => getPatientsByDoctor(user.email),
    [user.email],
  );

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

  return (
    <div className="dashboard-page">
      <h1>My patients</h1>
      <p className="dashboard-page__intro">
        Patients you have confirmed appointments with. Select a patient to view or add records.
      </p>

      <Card title="Patients">
        {patients.length === 0 ? (
          <div className="empty-state">
            <p>You do not have any patients yet.</p>
            <p className="empty-state__hint">
              Patients appear here after they book and you confirm an appointment.
            </p>
            <Link to={ROUTES.DOCTOR_APPOINTMENTS}>
              <Button variant="secondary">View appointments</Button>
            </Link>
          </div>
        ) : (
          <ul className="doctor-patient-list">
            {patients.map((patient) => (
              <li key={patient.id} className="doctor-patient-list__item">
                <div>
                  <strong>{patient.fullName}</strong>
                  <span className="doctor-patient-list__email">{patient.email}</span>
                </div>
                <div className="doctor-patient-list__secondary">
                  <span>Last visit: {formatDateTime(patient.lastVisit)}</span>
                  <Link
                    to={ROUTES.DOCTOR_PATIENT_RECORDS.replace(':patientId', patient.id)}
                  >
                    <Button variant="secondary">View records</Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default DoctorRecordsPage;
