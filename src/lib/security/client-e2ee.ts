/**
 * Optional true client-side End-to-End Encryption (E2EE) helpers using the
 * browser Web Crypto API (PBKDF2-SHA256 + AES-256-GCM).
 *
 * Files encrypted with these helpers never leave the browser in plaintext.
 * Note: Because only the holder of the passphrase/key can decrypt, lost keys
 * cannot be recovered by VendorFlow servers.
 */

export interface ClientEncryptedEnvelope {
  version: "vf-e2ee-v1";
  algorithm: "AES-256-GCM";
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  originalName: string;
  mimeType: string;
  encryptedAt: string;
}

const PBKDF2_ITERATIONS = 310_000;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptFileInBrowser(
  file: File,
  passphrase: string
): Promise<ClientEncryptedEnvelope> {
  if (passphrase.length < 10) {
    throw new Error("Use an encryption passphrase of at least 10 characters.");
  }
  const salt = new Uint8Array(new ArrayBuffer(16));
  window.crypto.getRandomValues(salt);
  const iv = new Uint8Array(new ArrayBuffer(12));
  window.crypto.getRandomValues(iv);
  const key = await deriveAesKey(passphrase, salt);
  const plaintext = await file.arrayBuffer();

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext
  );

  return {
    version: "vf-e2ee-v1",
    algorithm: "AES-256-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: PBKDF2_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertextBuffer)),
    originalName: file.name,
    mimeType: file.type || "application/octet-stream",
    encryptedAt: new Date().toISOString(),
  };
}

export async function decryptFileInBrowser(
  envelope: ClientEncryptedEnvelope,
  passphrase: string
): Promise<{ blob: Blob; fileName: string }> {
  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.ciphertext);
  const key = await deriveAesKey(passphrase, salt);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  return {
    blob: new Blob([decryptedBuffer], { type: envelope.mimeType }),
    fileName: envelope.originalName,
  };
}
