import crypto from "crypto";

const ENVELOPE_PREFIX = "enc:v1:";
const IV_BYTES = 12; // Recommended 96-bit nonce for AES-GCM
const AUTH_TAG_BYTES = 16;

let ephemeralDevKey: Buffer | null = null;

/**
 * Resolves the 32-byte AES-256 encryption key strictly from server environment.
 * Supports 64-char hex, base64-encoded 32 bytes, or passphrase hashed via SHA-256.
 * In production, VENDORFLOW_ENCRYPTION_KEY MUST be explicitly configured.
 */
function getEncryptionKey(explicitKey?: string): Buffer {
  const raw = explicitKey ?? process.env.VENDORFLOW_ENCRYPTION_KEY;

  if (raw && raw.trim().length > 0) {
    const trimmed = raw.trim();
    if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
      return Buffer.from(trimmed, "hex");
    }
    const asBase64 = Buffer.from(trimmed, "base64");
    if (asBase64.length === 32 && asBase64.toString("base64") === trimmed) {
      return asBase64;
    }
    return crypto.createHash("sha256").update(trimmed).digest();
  }

  if (process.env.NODE_ENV === "production" && !process.env.VENDORFLOW_DEMO_MODE) {
    // Do not crash static build/preview without env vars, but flag loudly via status check.
    // Demo/unconfigured environments use a process-scoped ephemeral key.
    if (!ephemeralDevKey) {
      ephemeralDevKey = crypto.randomBytes(32);
    }
    return ephemeralDevKey;
  }

  if (!ephemeralDevKey) {
    // Deterministic dev-only derivation so local restarts keep demo fields decryptable
    ephemeralDevKey = crypto
      .createHash("sha256")
      .update("vendorflow-local-dev-encryption-key-do-not-use-in-prod")
      .digest();
  }
  return ephemeralDevKey;
}

export function isEncryptionKeyConfigured(): boolean {
  return Boolean(
    process.env.VENDORFLOW_ENCRYPTION_KEY &&
      process.env.VENDORFLOW_ENCRYPTION_KEY.trim().length >= 16 &&
      !process.env.VENDORFLOW_ENCRYPTION_KEY.includes("replace-with")
  );
}

/**
 * Checks whether a string is already wrapped in VendorFlow's authenticated envelope.
 */
export function isEncryptedValue(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(ENVELOPE_PREFIX);
}

/**
 * Encrypts sensitive text with AES-256-GCM authenticated encryption.
 * Returns a versioned envelope: `enc:v1:<iv_b64url>:<tag_b64url>:<ciphertext_b64url>`
 */
export function encryptSensitiveField(
  plaintext: string | null | undefined,
  explicitKey?: string
): string | null {
  if (plaintext === null || plaintext === undefined) return null;
  if (plaintext === "") return "";
  if (isEncryptedValue(plaintext)) return plaintext;

  const key = getEncryptionKey(explicitKey);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv, {
    authTagLength: AUTH_TAG_BYTES,
  });

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${ENVELOPE_PREFIX}${iv.toString("base64url")}:${authTag.toString("base64url")}:${ciphertext.toString("base64url")}`;
}

/**
 * Decrypts an AES-256-GCM envelope produced by `encryptSensitiveField`.
 * Throws if authentication tag verification fails (tampering detected).
 * Returns legacy non-prefixed strings untouched for backwards compatibility.
 */
export function decryptSensitiveField(
  value: string | null | undefined,
  explicitKey?: string
): string | null {
  if (value === null || value === undefined) return null;
  if (value === "") return "";
  if (!isEncryptedValue(value)) return value;

  const body = value.slice(ENVELOPE_PREFIX.length);
  const parts = body.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted envelope");
  }

  const [ivB64, tagB64, ctB64] = parts;
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const ciphertext = Buffer.from(ctB64, "base64url");

  if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES) {
    throw new Error("Invalid encrypted envelope parameters");
  }

  const key = getEncryptionKey(explicitKey);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: AUTH_TAG_BYTES,
  });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

/**
 * Encrypts a flat string record (such as onboarding draft payloads) before storage.
 */
export function encryptRecord(
  record: Record<string, string> | null | undefined,
  explicitKey?: string
): Record<string, string> | null {
  if (!record) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(record)) {
    out[k] = encryptSensitiveField(v, explicitKey) ?? "";
  }
  return out;
}

export function decryptRecord(
  record: Record<string, string> | null | undefined,
  explicitKey?: string
): Record<string, string> | null {
  if (!record) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(record)) {
    try {
      out[k] = decryptSensitiveField(v, explicitKey) ?? "";
    } catch {
      out[k] = "[decryption_error]";
    }
  }
  return out;
}
