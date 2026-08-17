import { MOCK_API_DELAY, ROLES } from '../utils/constants';
import { getPatientByDoctor } from './patientService';

// Mock medical records store. Each record belongs to exactly one patient and was
// created by exactly one doctor. In a real system this data lives behind a secure
// backend API and authorization is enforced server-side.
const RECORDS = [
  {
    id: 'rec-1',
    patientId: 'patient@example.com',
    patientName: 'John Smith',
    doctorId: 'dr.ross@example.com',
    doctorName: 'Dr. Michael Ross',
    title: 'Blood Test Results',
    date: '2026-07-15T10:00:00',
    diagnosis: 'Hyperlipidaemia',
    summary: 'Cholesterol slightly elevated. Dietary changes recommended.',
    notes: 'Repeat lipid panel in 3 months.',
    createdAt: '2026-07-15T10:30:00',
    updatedAt: '2026-07-15T10:30:00',
  },
  {
    id: 'rec-2',
    patientId: 'patient@example.com',
    patientName: 'John Smith',
    doctorId: 'dr.chen@example.com',
    doctorName: 'Dr. Sarah Chen',
    title: 'Chest X-Ray',
    date: '2026-06-20T11:30:00',
    diagnosis: 'Normal',
    summary: 'No abnormalities detected. Routine follow-up in 12 months.',
    notes: '',
    createdAt: '2026-06-20T12:00:00',
    updatedAt: '2026-06-20T12:00:00',
  },
];

function delay() {
  return new Promise((resolve) => {
    setTimeout(resolve, MOCK_API_DELAY);
  });
}

function assertAuthenticated(currentUser) {
  if (!currentUser) {
    throw new Error('You must be signed in to access medical records');
  }
}

function assertDoctor(currentUser) {
  assertAuthenticated(currentUser);
  if (currentUser.role !== ROLES.DOCTOR) {
    throw new Error('Only doctors can create or edit medical records');
  }
}

function findRecord(recordId) {
  return RECORDS.find((record) => record.id === recordId) || null;
}

// Patients may view their own records. Doctors may view records they authored.
export function getRecordById(recordId, currentUser) {
  return delay().then(() => {
    assertAuthenticated(currentUser);

    const record = findRecord(recordId);
    if (!record) {
      throw new Error('Record not found');
    }

    const isOwner = record.patientId === currentUser.email;
    const isAuthor = record.doctorId === currentUser.email;

    if (!isOwner && !isAuthor) {
      throw new Error('You do not have permission to view this record');
    }

    return { ...record };
  });
}

// Returns all records for a patient. Only the patient themselves or the patient's
// doctors can read these.
export function getRecordsByPatient(patientId, currentUser) {
  return delay().then(async () => {
    assertAuthenticated(currentUser);

    if (currentUser.role === ROLES.PATIENT && currentUser.email !== patientId) {
      throw new Error('You can only view your own medical records');
    }

    if (currentUser.role === ROLES.DOCTOR) {
      const patient = await getPatientByDoctor(currentUser.email, patientId);
      if (!patient) {
        throw new Error('This patient is not under your care');
      }
    }

    return RECORDS.filter((record) => record.patientId === patientId).map(
      (record) => ({ ...record }),
    );
  });
}

// Returns all records authored by a specific doctor.
export function getRecordsByDoctor(doctorId, currentUser) {
  return delay().then(() => {
    assertDoctor(currentUser);

    if (currentUser.email !== doctorId) {
      throw new Error('You can only view records you authored');
    }

    return RECORDS.filter((record) => record.doctorId === doctorId).map(
      (record) => ({ ...record }),
    );
  });
}

// Doctors can create records for patients they have a confirmed appointment with.
export function createRecord(
  { patientId, title, date, diagnosis, summary, notes },
  currentUser,
) {
  return delay().then(async () => {
    assertDoctor(currentUser);

    if (!patientId || !title || !date || !summary) {
      throw new Error('Patient, title, date, and summary are required');
    }

    const patient = await getPatientByDoctor(currentUser.email, patientId);
    if (!patient) {
      throw new Error('This patient is not under your care');
    }

    const now = new Date().toISOString();
    const newRecord = {
      id: crypto.randomUUID(),
      patientId: patient.email,
      patientName: patient.fullName,
      doctorId: currentUser.email,
      doctorName: `Dr. ${currentUser.fullName}`,
      title: title.trim(),
      date,
      diagnosis: diagnosis ? diagnosis.trim() : '',
      summary: summary.trim(),
      notes: notes ? notes.trim() : '',
      createdAt: now,
      updatedAt: now,
    };

    RECORDS.push(newRecord);
    return { ...newRecord };
  });
}

// Doctors can edit records they authored.
export function updateRecord(
  recordId,
  { title, date, diagnosis, summary, notes },
  currentUser,
) {
  return delay().then(async () => {
    assertDoctor(currentUser);

    const record = findRecord(recordId);
    if (!record) {
      throw new Error('Record not found');
    }

    if (record.doctorId !== currentUser.email) {
      throw new Error('You can only edit records you created');
    }

    if (!title || !date || !summary) {
      throw new Error('Title, date, and summary are required');
    }

    record.title = title.trim();
    record.date = date;
    record.diagnosis = diagnosis ? diagnosis.trim() : '';
    record.summary = summary.trim();
    record.notes = notes ? notes.trim() : '';
    record.updatedAt = new Date().toISOString();

    return { ...record };
  });
}
