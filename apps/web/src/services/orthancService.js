const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

function getHeaders() {
  const token = localStorage.getItem('mini_shealth_access_token');
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  headers.Accept = 'application/json';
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

  const contentType = response.headers.get('Content-Type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

  if (!response.ok || (isJson && !data?.success)) {
    const message = (isJson && data?.error?.message) || `Request failed: ${response.status}`;
    throw new Error(message);
  }

  return isJson ? data.data : data;
}

export function getOrthancMapping(studyId) {
  return apiFetch(`/studies/${studyId}/orthanc-mapping`);
}

export function getStudyInstances(studyId) {
  return apiFetch(`/studies/${studyId}/instances`);
}

export function getStudySeries(studyId) {
  return apiFetch(`/studies/${studyId}/series`);
}

export function getSeriesInstances(studyId, seriesId) {
  return apiFetch(`/studies/${studyId}/series/${seriesId}/instances`);
}

export function getInstancePreviewUrl(studyId, instanceId, { size = 256, quality = 80 } = {}) {
  return `${API_BASE_URL}/studies/${studyId}/instances/${instanceId}/preview?size=${size}&quality=${quality}`;
}

/**
 * Fetch a preview image with the user's Bearer token and return a blob URL.
 * The caller is responsible for calling URL.revokeObjectURL(url) when done.
 */
export async function fetchInstancePreviewUrl(studyId, instanceId, { size = 256, quality = 80 } = {}) {
  const token = localStorage.getItem('mini_shealth_access_token');
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  headers.Accept = 'image/jpeg,image/png,image/svg+xml';

  const response = await fetch(getInstancePreviewUrl(studyId, instanceId, { size, quality }), { headers });
  if (!response.ok) {
    throw new Error(`Preview failed: ${response.status}`);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
