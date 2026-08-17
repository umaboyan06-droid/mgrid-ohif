import { MOCK_API_DELAY } from '../utils/constants';

// Shared in-memory appointment store. This behaves like a backend database table.
// All reads and writes go through the functions below so the data stays consistent.
const APPOINTMENTS = [
  {
    id: 'appt-demo-doctor-one',
    patientId: 'f31f09d1-4c94-4ee4-94d3-e4f266ac7efb',
    patientName: 'Patient One',
    doctorId: 'doctor@example.com',
    doctorName: 'Doctor One',
    speciality: 'Radiology',
    date: '2026-08-11T10:00:00',
    status: 'confirmed',
    reason: 'DICOM study review',
  },
  {
    id: 'appt-1',
    patientId: 'patient@example.com',
    patientName: 'John Smith',
    doctorId: 'dr.chen@example.com',
    doctorName: 'Dr. Sarah Chen',
    speciality: 'Cardiology',
    date: '2026-08-05T09:30:00',
    status: 'confirmed',
    reason: 'Annual heart check-up',
  },
  {
    id: 'appt-2',
    patientId: 'patient@example.com',
    patientName: 'John Smith',
    doctorId: 'dr.ross@example.com',
    doctorName: 'Dr. Michael Ross',
    speciality: 'General Practice',
    date: '2026-08-12T14:00:00',
    status: 'pending',
    reason: 'Follow-up on blood work',
  },
  {
    id: 'appt-3',
    patientId: 'patient@example.com',
    patientName: 'John Smith',
    doctorId: 'dr.chen@example.com',
    doctorName: 'Dr. Sarah Chen',
    speciality: 'Cardiology',
    date: '2026-08-05T11:00:00',
    status: 'confirmed',
    reason: 'Post-surgery review',
  },
  {
    id: 'appt-4',
    patientId: 'emily@example.com',
    patientName: 'Emily Davis',
    doctorId: 'dr.chen@example.com',
    doctorName: 'Dr. Sarah Chen',
    speciality: 'Cardiology',
    date: '2026-08-06T10:00:00',
    status: 'pending',
    reason: 'Chest discomfort',
  },
];

const VALID_TRANSITIONS = {
  pending: ['confirmed', 'cancelled', 'rejected'],
  confirmed: ['cancelled'],
};

function delay() {
  return new Promise((resolve) => {
    setTimeout(resolve, MOCK_API_DELAY);
  });
}

export function getAppointmentsByPatient(patientId) {
  return delay().then(() => {
    return APPOINTMENTS.filter((appointment) => appointment.patientId === patientId);
  });
}

export function getAppointmentsByDoctor(doctorId) {
  return delay().then(() => {
    return APPOINTMENTS.filter((appointment) => appointment.doctorId === doctorId);
  });
}

export function getAppointmentById(appointmentId) {
  return delay().then(() => {
    const appointment = APPOINTMENTS.find((item) => item.id === appointmentId);
    if (!appointment) {
      throw new Error('Appointment not found');
    }
    return appointment;
  });
}

export function createAppointment({ patient, doctor, date, reason }) {
  return delay().then(() => {
    if (!patient || !doctor || !date || !reason) {
      throw new Error('Patient, doctor, date, and reason are required');
    }

    const newAppointment = {
      id: crypto.randomUUID(),
      patientId: patient.email,
      patientName: patient.fullName,
      doctorId: doctor.email,
      doctorName: doctor.fullName,
      speciality: doctor.speciality,
      date,
      status: 'pending',
      reason,
    };

    APPOINTMENTS.push(newAppointment);
    return newAppointment;
  });
}

export function updateAppointmentStatus(appointmentId, newStatus) {
  return delay().then(() => {
    const appointment = APPOINTMENTS.find((item) => item.id === appointmentId);
    if (!appointment) {
      throw new Error('Appointment not found');
    }

    const allowed = VALID_TRANSITIONS[appointment.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new Error(
        `Cannot change appointment from ${appointment.status} to ${newStatus}`,
      );
    }

    appointment.status = newStatus;
    return appointment;
  });
}

export function cancelAppointment(appointmentId) {
  return updateAppointmentStatus(appointmentId, 'cancelled');
}

// Returns confirmed appointments for a doctor. This is used to derive the doctor's
// patient list in other services without exposing the raw APPOINTMENTS array.
export function getConfirmedAppointmentsByDoctor(doctorId) {
  return delay().then(() => {
    return APPOINTMENTS.filter(
      (appointment) =>
        appointment.doctorId === doctorId && appointment.status === 'confirmed',
    );
  });
}
