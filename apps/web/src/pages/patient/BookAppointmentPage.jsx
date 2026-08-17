import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner, InputField } from '../../components/common';
import { ROUTES } from '../../utils/constants';
import { getDoctorById, getDoctorAvailableSlots } from '../../services/doctorService';
import { createAppointment } from '../../services/appointmentService';
import './BookAppointmentPage.css';

function BookAppointmentPage() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const initialSlot = searchParams.get('slot') || '';

  const { data: doctor, isLoading: doctorLoading } = useFetch(
    () => getDoctorById(doctorId),
    [doctorId],
  );

  const { data: slots, isLoading: slotsLoading } = useFetch(
    () => getDoctorAvailableSlots(doctorId),
    [doctorId],
  );

  const [form, setForm] = useState({ slot: initialSlot, reason: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  usePageTitle(doctor ? `Book with Dr. ${doctor.fullName}` : 'Book appointment');

  // Update selected slot when available slots load if nothing was preselected.
  useEffect(() => {
    if (slots && slots.length && !form.slot) {
      setForm((previous) => ({ ...previous, slot: slots[0] }));
    }
  }, [slots, form.slot]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setSubmitError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.slot || !form.reason.trim()) {
      setSubmitError('Please select a time slot and provide a reason.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await createAppointment({
        patient: user,
        doctor,
        date: form.slot,
        reason: form.reason.trim(),
      });
      navigate(ROUTES.PATIENT_APPOINTMENTS);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (doctorLoading || slotsLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (!doctor) {
    return <p className="data-error">Doctor not found.</p>;
  }

  return (
    <div className="dashboard-page">
      <h1>Book an appointment</h1>
      <p className="dashboard-page__intro">
        With Dr. {doctor.fullName} · {doctor.speciality}
      </p>

      <div className="booking-grid">
        <Card title="Select a time slot">
          <form onSubmit={handleSubmit}>
            <div className="input-field">
              <label htmlFor="slot" className="input-field__label">
                Available slot
              </label>
              <select
                id="slot"
                name="slot"
                value={form.slot}
                onChange={handleChange}
                className="input-field__input"
                required
              >
                <option value="">Choose a slot...</option>
                {slots.map((slot) => (
                  <option key={slot} value={slot}>
                    {new Date(slot).toLocaleString('en-GB')}
                  </option>
                ))}
              </select>
            </div>

            <InputField
              label="Reason for visit"
              id="reason"
              name="reason"
              value={form.reason}
              onChange={handleChange}
              placeholder="e.g. Annual check-up, follow-up blood work"
              required
            />

            {submitError && <p className="form-error">{submitError}</p>}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Booking...' : 'Confirm booking'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
