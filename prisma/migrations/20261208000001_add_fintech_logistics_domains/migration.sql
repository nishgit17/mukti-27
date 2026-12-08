-- Add current problem-statement domains while retaining legacy enum values
-- for existing registrations that selected the previous domain names.
ALTER TYPE "ProblemDomain" ADD VALUE IF NOT EXISTS 'FINTECH';
ALTER TYPE "ProblemDomain" ADD VALUE IF NOT EXISTS 'LOGISTICS';
