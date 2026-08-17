import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import {
  getAppointmentsByPatient,
  cancelAppointment,
} from '../../services/appointmentService';
import AppointmentCard from '../../components/patient/AppointmentCard';
import './AppointmentsPage.css';

function AppointmentsPage() {
  const { user } = useAuth();
  usePageTitle('My appointments');

  const {
    data: appointments,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getAppointmentsByPatient(user.email), [user.email]);

  const handleCancel = async (appointmentId) => {
    try {
      await cancelAppointment(appointmentId);
      refetch();
    } catch (err) {
      // eslint-disable-next-line no-alert
      alert(err.message);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>My appointments</h1>
          <p className="dashboard-page__intro">
            View, manage, and book your upcoming appointments.
          </p>
        </div>
        <Link to={ROUTES.DOCTORS}>
          <Button>Book new appointment</Button>
        </Link>
      </div>

      {isLoading && (
        <div className="page-loading">
          <Spinner />
        </div>
      )}

      {error && <p className="data-error">{error}</p>}

      {!isLoading && !error && (
        <Card title="All appointments">
          {appointments.length === 0 ? (
            <p>You have no appointments yet. Book your first one above.</p>
          ) : (
            <div className="appointment-list">
              {appointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  showActions
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default AppointmentsPage;
