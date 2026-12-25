import crypto from "crypto";

/**
 * Generates a cryptographically secure URL-safe random token for supplier invitations.
 * Only the SHA-256 hash should ever be persisted in the database.
 */
export function generateSecureToken(bytes = 32): { raw: string; hash: string } {
  const raw = crypto.randomBytes(bytes).toString("base64url");
  return {
    raw,
    hash: hashToken(raw),
  };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function timingSafeTokenEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
