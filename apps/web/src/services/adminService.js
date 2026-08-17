import { get } from './apiClient';

export function getAssignmentDashboard() {
  return get('/admin/assignments/dashboard');
}
