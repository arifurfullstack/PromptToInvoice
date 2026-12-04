-- Phase 2: Add encrypted TOTP secret and hashed backup codes to users
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "mfa_secret_enc" TEXT,
  ADD COLUMN IF NOT EXISTS "mfa_backup_codes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
