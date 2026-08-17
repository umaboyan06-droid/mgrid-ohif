-- Add assignment status tracking to Study
CREATE TYPE "AssignmentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
ALTER TABLE "studies" ADD COLUMN "assignment_status" "AssignmentStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "studies" ADD COLUMN "assignment_accepted_at" TIMESTAMP(3);
ALTER TABLE "studies" ADD COLUMN "assignment_rejected_at" TIMESTAMP(3);

CREATE INDEX "studies_assignment_status_idx" ON "studies"("assignment_status");
