export enum Role {
  PATIENT = "PATIENT",
  DOCTOR = "DOCTOR",
  RADIOLOGIST = "RADIOLOGIST",
  ADMIN = "ADMIN",
}

export const roleLabels: Record<Role, string> = {
  [Role.PATIENT]: "Patient",
  [Role.DOCTOR]: "Doctor",
  [Role.RADIOLOGIST]: "Radiologist",
  [Role.ADMIN]: "Admin",
};
