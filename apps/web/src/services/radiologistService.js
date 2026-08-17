import { post, get } from './apiClient';

export function getRadiologistWorklist(user) {
  return get('/radiologists/assignments/worklist', user);
}

export function acceptStudyAssignment(studyId, user) {
  return post(`/radiologists/assignments/${studyId}/accept`, {}, user);
}

export function rejectStudyAssignment(studyId, reason, user) {
  return post(`/radiologists/assignments/${studyId}/reject`, { reason }, user);
}

export function saveReportDraft(studyId, { findings, notes }, user) {
  return post(`/radiologists/reports/${studyId}/draft`, { findings, notes }, user);
}

export function submitRadiologistReportFromQueue(studyId, { findings, notes }, user) {
  return post(`/radiologists/reports/${studyId}/submit`, { findings, notes }, user);
}

export function getRadiologistReportSummary(studyId, user) {
  return get(`/radiologists/reports/${studyId}/summary`, user);
}
