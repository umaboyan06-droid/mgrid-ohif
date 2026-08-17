import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useFetch from '../../hooks/useFetch';
import { getAppointmentsByDoctor } from '../../services/appointmentService';
import { getStudyPlans } from '../../services/aiStudyService';
import { Card, Badge, Button } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import './DoctorDashboardPage.css';

// Simulated patient list for the doctor view.
const PATIENTS = [
  { id: 'p1', fullName: 'John Smith', age: 42, lastVisit: '2026-07-15T10:00:00' },
  { id: 'p2', fullName: 'Emily Davis', age: 34, lastVisit: '2026-07-20T09:00:00' },
  { id: 'p3', fullName: 'Robert Brown', age: 58, lastVisit: '2026-06-30T14:30:00' },
];

function DoctorDashboardPage() {
  const { user } = useAuth();

  const {
    data: appointments,
    isLoading: appointmentsLoading,
    error: appointmentsError,
  } = useFetch(() => getAppointmentsByDoctor(user.email), [user.email]);

  const {
    data: studyPlans,
    isLoading: studyPlansLoading,
    error: studyPlansError,
  } = useFetch(() => getStudyPlans(user), [user]);

  return (
    <div className="dashboard-page">
      <h1>Welcome, Dr. {user.fullName}</h1>
      <p className="dashboard-page__intro">Manage your schedule and patients.</p>

      <div className="dashboard-grid">
        <Card
          title="Today's schedule"
          action={
            <Link to={ROUTES.DOCTOR_APPOINTMENTS}>
              <Button variant="secondary">View all</Button>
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
          title="My patients"
          action={
            <Link to={ROUTES.DOCTOR_RECORDS}>
              <Button variant="secondary">Manage records</Button>
            </Link>
          }
        >
          <PatientList patients={PATIENTS} />
        </Card>

        <Card
          title="AI Study"
          action={
            <Link to={ROUTES.DOCTOR_STUDY}>
              <Button variant="secondary">Study</Button>
            </Link>
          }
        >
          <StudyPlanSummary
            plans={studyPlans}
            isLoading={studyPlansLoading}
            error={studyPlansError}
          />
        </Card>
      </div>
    </div>
  );
}

function AppointmentList({ items, isLoading, error }) {
  if (isLoading) return <p>Loading schedule...</p>;
  if (error) return <p className="data-error">{error}</p>;
  if (!items || !items.length) return <p>No appointments today.</p>;

  return (
    <ul className="data-list">
      {items.map((appointment) => (
        <li key={appointment.id} className="data-list__item">
          <div className="data-list__primary">
            <strong>{appointment.patientName}</strong>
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

function PatientList({ patients }) {
  if (!patients.length) return <p>No patients assigned.</p>;

  return (
    <ul className="data-list">
      {patients.map((patient) => (
        <li key={patient.id} className="data-list__item">
          <div className="data-list__primary">
            <strong>{patient.fullName}</strong>
            <span className="data-list__meta">Age {patient.age}</span>
          </div>
          <div className="data-list__secondary">
            <span>Last visit: {formatDateTime(patient.lastVisit)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function StudyPlanSummary({ plans, isLoading, error }) {
  if (isLoading) return <p>Loading study plans...</p>;
  if (error) return <p className="data-error">{error}</p>;
  if (!plans || !plans.length) return <p>No active study plans. Generate one to start learning.</p>;

  const activePlan = plans[0];
  const completedItems = activePlan.items.filter((item) => item.completed).length;
  const progress = activePlan.items.length > 0
    ? Math.round((completedItems / activePlan.items.length) * 100)
    : 0;

  return (
    <div>
      <p>
        <strong>{activePlan.topicTitle}</strong> — {progress}% complete
      </p>
      <p className="data-list__note">{activePlan.difficulty} difficulty</p>
    </div>
  );
}

export default DoctorDashboardPage;
