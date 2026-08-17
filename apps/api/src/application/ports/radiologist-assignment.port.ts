import type { StudyEntity, UserEntity } from "../../domain/entities/index.js";

export interface AssignmentStrategy {
  select(candidates: UserEntity[], study: StudyEntity): UserEntity | null;
}

export interface RadiologistAssignmentPort {
  assign(studyId: string, source: string, requestedById?: string | null, excludeRadiologistId?: string | null): Promise<AssignmentResult>;
  assignManual(studyId: string, radiologistId: string, requestedById: string): Promise<AssignmentResult>;
  acceptAssignment(studyId: string, radiologistId: string): Promise<AssignmentResult>;
  rejectAssignment(studyId: string, radiologistId: string, reason?: string): Promise<AssignmentResult>;
  getAssignmentQueue(limit: number): Promise<StudyEntity[]>;
  getRadiologistQueue(radiologistId: string, limit: number): Promise<StudyEntity[]>;
}

export interface AssignmentResult {
  assigned: boolean;
  studyId: string;
  radiologistId: string | null;
  radiologistName: string | null;
  source: string;
  reason: string | null;
}
