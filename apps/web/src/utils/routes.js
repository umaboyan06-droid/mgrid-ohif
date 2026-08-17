import { ROUTES, ROLES } from './constants';

// Returns the default landing route for a given role.
// Centralising this prevents hard-coded role checks scattered through pages.
export function getDashboardRoute(role) {
  switch (role) {
    case ROLES.ADMIN:
      return ROUTES.ADMIN_STUDIES;
    case ROLES.RADIOLOGIST:
      return ROUTES.RADIOLOGIST_STUDIES;
    case ROLES.DOCTOR:
      return ROUTES.DOCTOR_DASHBOARD;
    case ROLES.PATIENT:
    default:
      return ROUTES.PATIENT_DASHBOARD;
  }
}

// Returns the studies route for a given role so components can link without branching logic.
export function getStudiesRoute(role) {
  switch (role) {
    case ROLES.ADMIN:
      return ROUTES.ADMIN_STUDIES;
    case ROLES.RADIOLOGIST:
      return ROUTES.RADIOLOGIST_STUDIES;
    case ROLES.DOCTOR:
      return ROUTES.DOCTOR_STUDIES;
    case ROLES.PATIENT:
    default:
      return ROUTES.PATIENT_STUDIES;
  }
}
