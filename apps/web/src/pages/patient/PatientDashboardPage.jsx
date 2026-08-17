import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import { getAppointmentsByPatient } from '../../services/appointmentService';
import { getRecordsByPatient } from '../../services/recordService';
import { Card, Badge, Button } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import './PatientDashboardPage.css';

function PatientDashboardPage() {
  const { user } = useAuth();

  // Two independent data calls. Each uses useFetch so it manages its own loading/error state.
  const {
    data: appointments,
    isLoading: appointmentsLoading,
    error: appointmentsError,
  } = useFetch(() => getAppointmentsByPatient(user.email), [user.email]);

  const {
    data: records,
    isLoading: recordsLoading,
    error: recordsError,
  } = useFetch(() => getRecordsByPatient(user.email, user), [user.email]);

  return (
    <div className="dashboard-page">
      <h1>Welcome, {user.fullName}</h1>
      <p className="dashboard-page__intro">Here is a summary of your health activity.</p>

      <div className="dashboard-grid">
        <Card
          title="Upcoming appointments"
          action={
            <Link to={ROUTES.DOCTORS}>
              <Button variant="secondary">Book new</Button>
            </Link>
          }
        >
          <AppointmentList
            items={appointments}
            isLoading={appointmentsLoading}
            error={appointmentsError}
          />
        </Card>

        <Card
          title="Recent medical records"
          action={
            <Link to={ROUTES.PATIENT_RECORDS}>
              <Button variant="secondary">View all</Button>
            </Link>
          }
        >
          <RecordList items={records} isLoading={recordsLoading} error={recordsError} />
        </Card>
      </div>
    </div>
  );
}

function AppointmentList({ items, isLoading, error }) {
  if (isLoading) return <p>Loading appointments...</p>;
  if (error) return <p className="data-error">{error}</p>;
  if (!items || !items.length) return <p>No upcoming appointments.</p>;

  return (
    <ul className="data-list">
      {items.map((appointment) => (
        <li key={appointment.id} className="data-list__item">
          <div className="data-list__primary">
            <strong>{appointment.doctorName}</strong>
            <span className="data-list__meta">{appointment.speciality}</span>
          </div>
          <div className="data-list__secondary">
            <span>{formatDateTime(appointment.date)}</span>
            <Badge variant={appointment.status}>{appointment.status}</Badge>
          </div>
          <p className="data-list__note">{appointment.reason}</p>
        </li>
      ))}
    </ul>
  );
}

function RecordList({ items, isLoading, error }) {
  if (isLoading) return <p>Loading records...</p>;
  if (error) return <p className="data-error">{error}</p>;
  if (!items || !items.length) return <p>No records on file.</p>;

  return (
    <ul className="data-list">
      {items.map((record) => (
        <li key={record.id} className="data-list__item">
          <div className="data-list__primary">
            <strong>{record.title}</strong>
            <span className="data-list__meta">{record.doctorName}</span>
          </div>
          <div className="data-list__secondary">
            <span>{formatDateTime(record.date)}</span>
          </div>
          <p className="data-list__note">{record.summary}</p>
        </li>
      ))}
    </ul>
  );
}

export default PatientDashboardPage;
