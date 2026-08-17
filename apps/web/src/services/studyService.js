import { getAccessToken } from './authService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

function getHeaders() {
  const token = getAccessToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    const message = data?.error?.message || `Request failed: ${response.status}`;
    throw new Error(message);
  }

  return data.data;
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.floor(Math.log10(bytes) / 3);
  const value = (bytes / 1000 ** index).toFixed(1);
  return `${value} ${units[index]}`;
}

// Backend returns uppercase status strings; the UI expects lowercase.
function normalizeStatus(status) {
  return status ? status.toLowerCase() : '';
}

// Backend stores AI findings as { summary, findings[], raw }. The UI expects an array
// of { label, result, confidence }.
function normalizeAiFindings(aiFindings) {
  if (!aiFindings) return [];
  if (Array.isArray(aiFindings)) return aiFindings;
  if (aiFindings.findings && Array.isArray(aiFindings.findings)) {
    return aiFindings.findings.map((finding) => ({
      label: finding.label,
      result: finding.label,
      confidence: finding.confidence,
    }));
  }
  return [];
}

function normalizeAiStatus(aiFindings, fallback) {
  if (!aiFindings) return fallback;
  if (aiFindings.summary) return aiFindings.summary;
  return fallback;
}

// Convert a backend study object into the shape the UI components expect.
function normalizeStudy(study, currentUser) {
  const aiFindings = normalizeAiFindings(study.aiFindings);
  const aiStatus = normalizeAiStatus(study.aiFindings, study.aiStatus);
  return {
    ...study,
    status: normalizeStatus(study.status),
    aiFindings,
    aiStatus,
    uploaderName: study.uploaderName || (study.uploaderId === currentUser?.id ? currentUser?.fullName : study.uploaderId),
    uploaderRole: (study.uploaderRole || currentUser?.role || '').toLowerCase(),
    assignedRadiologistId: study.radiologistId,
    assignedRadiologistName: study.assignedRadiologistName,
  };
}

export function getStudies(currentUser) {
  return apiFetch('/studies').then((studies) =>
    studies.map((study) => normalizeStudy(study, currentUser)),
  );
}

export function getStudyById(studyId, currentUser) {
  return apiFetch(`/studies/${studyId}`).then((study) => normalizeStudy(study, currentUser));
}

export function uploadStudy({ file, patientId, patientName, modality, description }, currentUser) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('patientId', patientId);
  formData.append('modality', modality);
  if (description) {
    formData.append('description', description);
  }

  return apiFetch('/studies/upload', {
    method: 'POST',
    body: formData,
    headers: {}, // Let fetch set the multipart boundary automatically.
  }).then((result) => normalizeStudy(result.study, currentUser));
}

export function deleteStudy(studyId) {
  return apiFetch(`/studies/${studyId}`, {
    method: 'DELETE',
  }).then(() => ({ success: true }));
}

export function getRadiologists() {
  return apiFetch('/radiologists');
}

export function assignRadiologist(studyId, radiologistId) {
  return apiFetch(`/radiologists/assignments/${studyId}/assign`, {
    method: 'POST',
    body: JSON.stringify({ radiologistId }),
  });
}

export function submitRadiologistReport(studyId, { report, notes }) {
  return apiFetch(`/studies/${studyId}/report`, {
    method: 'POST',
    body: JSON.stringify({ findings: report, notes }),
  });
}

export { formatFileSize };
