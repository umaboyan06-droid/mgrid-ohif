import { MOCK_API_DELAY } from '../utils/constants';

// Mock directory of doctors. In production this would come from a provider API.
const DOCTORS = [
  {
    id: 'dr.chen@example.com',
    fullName: 'Sarah Chen',
    email: 'dr.chen@example.com',
    speciality: 'Cardiology',
    bio: 'Board-certified cardiologist with 12 years of experience in preventive cardiology and heart failure management.',
    image: '/doctor-chen.png',
    rating: 4.9,
    reviewCount: 124,
    availableSlots: [
      '2026-08-05T09:00:00',
      '2026-08-05T09:30:00',
      '2026-08-05T11:00:00',
      '2026-08-05T14:00:00',
      '2026-08-06T10:00:00',
      '2026-08-06T11:30:00',
    ],
  },
  {
    id: 'dr.ross@example.com',
    fullName: 'Michael Ross',
    email: 'dr.ross@example.com',
    speciality: 'General Practice',
    bio: 'Family physician focused on holistic primary care, chronic disease management, and patient education.',
    image: '/doctor-ross.png',
    rating: 4.7,
    reviewCount: 89,
    availableSlots: [
      '2026-08-05T08:00:00',
      '2026-08-05T10:00:00',
      '2026-08-05T15:00:00',
      '2026-08-06T09:00:00',
      '2026-08-06T14:00:00',
    ],
  },
  {
    id: 'dr.patel@example.com',
    fullName: 'Anita Patel',
    email: 'dr.patel@example.com',
    speciality: 'Dermatology',
    bio: 'Dermatologist specializing in medical dermatology, skin cancer screening, and cosmetic procedures.',
    image: '/doctor-patel.png',
    rating: 4.8,
    reviewCount: 102,
    availableSlots: [
      '2026-08-05T08:30:00',
      '2026-08-05T13:00:00',
      '2026-08-06T08:00:00',
      '2026-08-06T12:00:00',
    ],
  },
];

function delay() {
  return new Promise((resolve) => {
    setTimeout(resolve, MOCK_API_DELAY);
  });
}

export function getAllDoctors() {
  return delay().then(() => [...DOCTORS]);
}

export function getDoctorById(doctorId) {
  return delay().then(() => {
    const doctor = DOCTORS.find((item) => item.id === doctorId);
    if (!doctor) {
      throw new Error('Doctor not found');
    }
    return { ...doctor };
  });
}

export function getDoctorByEmail(email) {
  return delay().then(() => {
    const doctor = DOCTORS.find((item) => item.email === email);
    if (!doctor) {
      throw new Error('Doctor not found');
    }
    return { ...doctor };
  });
}

// Returns time slots that have not already been booked by another patient.
export function getDoctorAvailableSlots(doctorId) {
  return delay().then(() => {
    const doctor = DOCTORS.find((item) => item.id === doctorId);
    if (!doctor) {
      throw new Error('Doctor not found');
    }
    return [...doctor.availableSlots];
  });
}

export function formatDoctorName(doctor) {
  return `Dr. ${doctor.fullName}`;
}
