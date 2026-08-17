import { getConfirmedAppointmentsByDoctor } from './appointmentService';

// Patient service derives a doctor's patient list from confirmed appointments.
// In production this would query a dedicated patients table; here we avoid data
// duplication by reusing the appointment relationship as the source of truth.

/**
 * Returns all distinct patients who have a confirmed appointment with the doctor.
 * @param {string} doctorId - Doctor's email.
 * @returns {Promise<Array<{id: string, fullName: string, email: string, lastVisit: string}>>}
 */
export function getPatientsByDoctor(doctorId) {
  return getConfirmedAppointmentsByDoctor(doctorId).then((appointments) => {
    const byPatient = new Map();

    for (const appointment of appointments) {
      const existing = byPatient.get(appointment.patientId);
      const isNewer =
        !existing || new Date(appointment.date) > new Date(existing.lastVisit);

      if (isNewer) {
        byPatient.set(appointment.patientId, {
          id: appointment.patientId,
          email: appointment.patientId,
          fullName: appointment.patientName,
          lastVisit: appointment.date,
        });
      }
    }

    return Array.from(byPatient.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
  });
}

/**
 * Looks up a single patient by email if they have a confirmed appointment
 * with the doctor. Returns null if there is no relationship.
 * @param {string} doctorId - Doctor's email.
 * @param {string} patientId - Patient's email.
 * @returns {Promise<object|null>}
 */
export function getPatientByDoctor(doctorId, patientId) {
  return getPatientsByDoctor(doctorId).then((patients) => {
    return patients.find((patient) => patient.id === patientId) || null;
  });
}
