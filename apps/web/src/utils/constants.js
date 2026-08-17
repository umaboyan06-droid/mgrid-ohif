// Application-wide constants.
// Keeping constants in one file makes the app easier to maintain and localise later.

export const APP_NAME = 'Mini SHealth';

export const ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  RADIOLOGIST: 'radiologist',
  ADMIN: 'admin',
};

export const UPLOAD_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

export const STUDY_STATUS = {
  CREATED: 'created',
  QUEUED: 'queued',
  AI_PROCESSING: 'ai_processing',
  AI_COMPLETE: 'ai_complete',
  RADIOLOGIST_REVIEW: 'radiologist_review',
  RADIOLOGIST_ACCEPTED: 'radiologist_accepted',
  REPORT_GENERATED: 'report_generated',
  FAILED: 'failed',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DOCTORS: '/doctors',
  DOCTOR_PROFILE: '/doctors/:doctorId',
  BOOK_APPOINTMENT: '/doctors/:doctorId/book',
  PATIENT_DASHBOARD: '/patient/dashboard',
  PATIENT_APPOINTMENTS: '/patient/appointments',
  PATIENT_RECORDS: '/patient/records',
  PATIENT_STUDIES: '/patient/studies',
  PATIENT_STUDY_DETAIL: '/patient/studies/:studyId',
  DOCTOR_DASHBOARD: '/doctor/dashboard',
  DOCTOR_APPOINTMENTS: '/doctor/appointments',
  DOCTOR_RECORDS: '/doctor/records',
  DOCTOR_PATIENT_RECORDS: '/doctor/records/:patientId',
  DOCTOR_NEW_RECORD: '/doctor/records/:patientId/new',
  DOCTOR_EDIT_RECORD: '/doctor/records/:patientId/edit/:recordId',
  DOCTOR_STUDY: '/doctor/study',
  DOCTOR_NEW_STUDY_PLAN: '/doctor/study/new',
  DOCTOR_STUDY_PLAN_DETAIL: '/doctor/study/:planId',
  DOCTOR_STUDIES: '/doctor/studies',
  DOCTOR_STUDY_DETAIL: '/doctor/studies/:studyId',
  RADIOLOGIST_DASHBOARD: '/radiologist/dashboard',
  RADIOLOGIST_STUDIES: '/radiologist/studies',
  RADIOLOGIST_STUDY_DETAIL: '/radiologist/studies/:studyId',
  RADIOLOGIST_WORK_QUEUE: '/radiologist/work-queue',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_STUDIES: '/admin/studies',
  ADMIN_STUDY_DETAIL: '/admin/studies/:studyId',
  ADMIN_ASSIGNMENTS_DASHBOARD: '/admin/assignments',
};

// Simulated network delay for mock API calls (in milliseconds).
export const MOCK_API_DELAY = 600;
