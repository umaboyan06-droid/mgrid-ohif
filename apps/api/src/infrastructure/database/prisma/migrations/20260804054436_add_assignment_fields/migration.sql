-- Add assignment tracking fields to Study
ALTER TABLE "studies" ADD COLUMN "assignment_source" TEXT;
ALTER TABLE "studies" ADD COLUMN "assignment_requested_at" TIMESTAMP(3);
ALTER TABLE "studies" ADD COLUMN "assignment_failure_reason" TEXT;

CREATE INDEX "studies_assignment_source_idx" ON "studies"("assignment_source");
