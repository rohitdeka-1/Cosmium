-- Bring existing databases up to the current authentication and credit schema.
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'ADMIN');
CREATE TYPE "PlanTier" AS ENUM ('FREE', 'LEARNER', 'SCHOLAR', 'MASTER');
ALTER TYPE "ProjectState" ADD VALUE 'CLARIFYING';

ALTER TABLE "users"
  ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
  ADD COLUMN "plan" "PlanTier" NOT NULL DEFAULT 'FREE',
  ADD COLUMN "creditsBalance" INTEGER NOT NULL DEFAULT 200,
  ADD COLUMN "creditsResetAt" TIMESTAMP(3),
  ADD COLUMN "refreshTokenHash" TEXT,
  ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "projects"
  ADD COLUMN "clarificationData" JSONB,
  ALTER COLUMN "state" SET DEFAULT 'CLARIFYING';

CREATE TABLE "credit_transactions" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "projectId" TEXT,
  "amount" INTEGER NOT NULL,
  "balanceAfter" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "credit_transactions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "credit_transactions_userId_createdAt_idx" ON "credit_transactions"("userId", "createdAt");
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "subscription_plans" (
  "id" TEXT NOT NULL,
  "tier" "PlanTier" NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "priceInr" INTEGER NOT NULL,
  "creditsAllowance" INTEGER NOT NULL,
  "periodLabel" TEXT NOT NULL,
  "features" JSONB NOT NULL,
  "exampleNote" TEXT NOT NULL,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subscription_plans_tier_key" ON "subscription_plans"("tier");
