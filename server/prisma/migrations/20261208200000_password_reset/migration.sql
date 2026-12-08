ALTER TABLE "users" ADD COLUMN "passwordResetHash" TEXT;
ALTER TABLE "users" ADD COLUMN "passwordResetExpiresAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "users_passwordResetHash_key" ON "users"("passwordResetHash");
