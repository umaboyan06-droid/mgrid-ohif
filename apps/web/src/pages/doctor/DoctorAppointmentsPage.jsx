import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';
import { Card, Badge, Button, Spinner } from '../../components/common';
import { formatDateTime } from '../../utils/formatDate';
import {
  getAppointmentsByDoctor,
  updateAppointmentStatus,
} from '../../services/appointmentService';
import './DoctorAppointmentsPage.css';

function DoctorAppointmentsPage() {
  const { user } = useAuth();
  usePageTitle('Appointment requests');

  const {
    data: appointments,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getAppointmentsByDoctor(user.email), [user.email]);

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

  const pending = appointments.filter((item) => item.status === 'pending');
  const confirmed = appointments.filter((item) => item.status === 'confirmed');
  const cancelled = appointments.filter((item) => item.status === 'cancelled' || item.status === 'rejected');

  return (
    <div className="dashboard-page">
      <h1>Appointments</h1>
      <p className="dashboard-page__intro">
        Manage patient appointment requests and your schedule.
      </p>

      <div className="appointments-sections">
        <AppointmentSection
          title="Pending requests"
          items={pending}
          emptyText="No pending requests."
          showActions
          refetch={refetch}
        />

        <AppointmentSection
          title="Confirmed"
          items={confirmed}
          emptyText="No confirmed appointments."
          refetch={refetch}
        />

        <AppointmentSection
          title="Cancelled or rejected"
          items={cancelled}
          emptyText="No cancelled or rejected appointments."
          refetch={refetch}
        />
      </div>
    </div>
  );
}

function AppointmentSection({ title, items, emptyText, showActions, refetch }) {
  const [pendingIds, setPendingIds] = useState(new Set());

  const handleAction = async (appointmentId, newStatus) => {
    setPendingIds((previous) => new Set(previous).add(appointmentId));

    try {
      await updateAppointmentStatus(appointmentId, newStatus);
      await refetch();
    } catch (err) {
      // eslint-disable-next-line no-alert
      alert(err.message);
    } finally {
      setPendingIds((previous) => {
        const next = new Set(previous);
        next.delete(appointmentId);
        return next;
      });
    }
  };

  return (
    <Card title={title}>
      {items.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <ul className="doctor-appointment-list">
          {items.map((appointment) => (
            <li key={appointment.id} className="doctor-appointment-list__item">
              <div className="doctor-appointment-list__row">
                <div>
                  <strong>{appointment.patientName}</strong>
                  <span className="doctor-appointment-list__time">
                    {formatDateTime(appointment.date)}
                  </span>
                </div>
                <Badge variant={appointment.status}>{appointment.status}</Badge>
              </div>

              <p className="doctor-appointment-list__reason">{appointment.reason}</p>

              {showActions && (
                <div className="doctor-appointment-list__actions">
                  <Button
                    variant="secondary"
                    onClick={() => handleAction(appointment.id, 'confirmed')}
                    disabled={pendingIds.has(appointment.id)}
                  >
                    Confirm
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => handleAction(appointment.id, 'rejected')}
                    disabled={pendingIds.has(appointment.id)}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default DoctorAppointmentsPage;
