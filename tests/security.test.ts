import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertOrganizationAccess,
  canDecideApproval,
  hasPermission,
  isAuthorizedMasterAdmin,
} from "../src/lib/security/rbac";
import { generateSecureToken, hashToken, timingSafeTokenEqual } from "../src/lib/security/tokens";
import { buildSafeCsv, sanitizeCsvCell } from "../src/lib/security/csv";
import { checkRateLimit, resetRateLimitsForTest } from "../src/lib/security/rate-limit";
import {
  decryptRecord,
  decryptSensitiveField,
  encryptRecord,
  encryptSensitiveField,
  isEncryptedValue,
} from "../src/lib/security/encryption";
import { isTrustedRequestOrigin } from "../src/lib/security/csrf";
import { computeDocumentStatus, sanitizeRedirectPath } from "../src/lib/utils";

describe("Tenant Isolation & RBAC", () => {
  it("allows access only when user and resource share organizationId", () => {
    assert.equal(assertOrganizationAccess("org-a", "org-a"), true);
    assert.equal(assertOrganizationAccess("org-a", "org-b"), false);
    assert.equal(assertOrganizationAccess("", "org-a"), false);
    assert.equal(assertOrganizationAccess("org-a", ""), false);
  });

  it("enforces role permissions and prevents unrestricted master admin org doc access", () => {
    assert.equal(hasPermission("org_owner", "supplier:archive"), true);
    assert.equal(hasPermission("org_admin", "team:manage"), true);
    assert.equal(hasPermission("procurement_manager", "supplier:create"), true);
    assert.equal(hasPermission("procurement_manager", "supplier:archive"), false);
    assert.equal(hasPermission("employee", "supplier:read"), true);
    assert.equal(hasPermission("employee", "approval:decide"), false);
    assert.equal(hasPermission("supplier", "supplier:read"), false);
    assert.equal(hasPermission("supplier", "document:upload"), true);

    // Critical requirement: master_admin must NOT bypass tenant document isolation
    assert.equal(hasPermission("master_admin", "master_admin:access"), true);
    assert.equal(hasPermission("master_admin", "document:read"), false);
    assert.equal(hasPermission("master_admin", "supplier:read"), false);
  });
});

describe("Master Administrator Authorization", () => {
  it("never grants access when MASTER_ADMIN_EMAIL is unset or blank", () => {
    assert.equal(isAuthorizedMasterAdmin("gelotayush@gmail.com", undefined), false);
    assert.equal(isAuthorizedMasterAdmin("gelotayush@gmail.com", ""), false);
    assert.equal(isAuthorizedMasterAdmin("gelotayush@gmail.com", "not-an-email"), false);
  });

  it("matches strictly and case-insensitively against MASTER_ADMIN_EMAIL", () => {
    assert.equal(isAuthorizedMasterAdmin("GelotAyush@gmail.com", "gelotayush@gmail.com"), true);
    assert.equal(isAuthorizedMasterAdmin("attacker@example.com", "gelotayush@gmail.com"), false);
    assert.equal(isAuthorizedMasterAdmin(null, "gelotayush@gmail.com"), false);
  });
});

describe("Approval Workflow Safeguards", () => {
  it("blocks self-approval when organization policy prohibits it", () => {
    const blocked = canDecideApproval({
      role: "org_owner",
      actorUserId: "user-1",
      requestedByUserId: "user-1",
      blockSelfApproval: true,
    });
    assert.equal(blocked.allowed, false);

    const allowedOther = canDecideApproval({
      role: "procurement_manager",
      actorUserId: "user-2",
      requestedByUserId: "user-1",
      blockSelfApproval: true,
    });
    assert.equal(allowedOther.allowed, true);
  });

  it("blocks employees from deciding approvals even if not requester", () => {
    const denied = canDecideApproval({
      role: "employee",
      actorUserId: "user-2",
      requestedByUserId: "user-1",
      blockSelfApproval: false,
    });
    assert.equal(denied.allowed, false);
  });
});

describe("Supplier Invitation Token Security", () => {
  it("generates unique high-entropy tokens and stores deterministic SHA-256 hash", () => {
    const a = generateSecureToken(32);
    const b = generateSecureToken(32);
    assert.notEqual(a.raw, b.raw);
    assert.notEqual(a.hash, a.raw);
    assert.equal(hashToken(a.raw), a.hash);
    assert.equal(timingSafeTokenEqual(hashToken(a.raw), a.hash), true);
    assert.equal(timingSafeTokenEqual(hashToken(b.raw), a.hash), false);
  });
});

describe("AES-256-GCM Field Encryption", () => {
  const testKey = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("encrypts with unique random IVs and decrypts losslessly", () => {
    const secret = "EIN-82-4410921";
    const c1 = encryptSensitiveField(secret, testKey);
    const c2 = encryptSensitiveField(secret, testKey);

    assert.ok(c1 && isEncryptedValue(c1));
    assert.ok(c2 && isEncryptedValue(c2));
    assert.notEqual(c1, secret);
    assert.notEqual(c1, c2);
    assert.equal(decryptSensitiveField(c1, testKey), secret);
    assert.equal(decryptSensitiveField(c2, testKey), secret);
  });

  it("detects ciphertext tampering via GCM auth tag verification", () => {
    const enc = encryptSensitiveField("VAT-DE311092441", testKey)!;
    const tampered = `${enc.slice(0, -2)}AA`;
    assert.throws(() => decryptSensitiveField(tampered, testKey));
  });

  it("preserves legacy plaintext fields and encrypts/decrypts record payloads", () => {
    assert.equal(decryptSensitiveField("LEGACY-PLAIN-123", testKey), "LEGACY-PLAIN-123");
    const draft = { companyName: "Acme Corp", taxReference: "GST-29AABCK1234F1Z5" };
    const encrypted = encryptRecord(draft, testKey)!;
    assert.ok(isEncryptedValue(encrypted.taxReference));
    assert.deepEqual(decryptRecord(encrypted, testKey), draft);
  });
});

describe("CSRF Same-Origin Protection", () => {
  it("allows safe methods and matching origins, rejects cross-origin writes", () => {
    assert.equal(
      isTrustedRequestOrigin({
        method: "GET",
        originHeader: "https://evil.example",
        hostHeader: "vendorflow.example",
      }),
      true
    );
    assert.equal(
      isTrustedRequestOrigin({
        method: "POST",
        originHeader: "https://vendorflow.example",
        hostHeader: "vendorflow.example",
      }),
      true
    );
    assert.equal(
      isTrustedRequestOrigin({
        method: "POST",
        originHeader: "https://evil.example",
        hostHeader: "vendorflow.example",
      }),
      false
    );
    assert.equal(
      isTrustedRequestOrigin({
        method: "DELETE",
        originHeader: "https://main.abc123.amplifyapp.com",
        hostHeader: "vendorflow.internal",
        allowedAppUrl: "https://main.abc123.amplifyapp.com",
      }),
      true
    );
  });
});

describe("CSV Formula Injection Protection", () => {
  it("neutralizes cells starting with formula characters", () => {
    assert.equal(sanitizeCsvCell("=CMD|' /C calc'!A0"), `"'=CMD|' /C calc'!A0"`);
    assert.equal(sanitizeCsvCell("+1+1"), `"'+1+1"`);
    assert.equal(sanitizeCsvCell("-10"), `"'-10"`);
    assert.equal(sanitizeCsvCell("@SUM(A1)"), `"'@SUM(A1)"`);
    assert.equal(sanitizeCsvCell(`Safe "Vendor"`), `"Safe ""Vendor"""`);
    const csv = buildSafeCsv(["Name"], [["=EVIL()"]]);
    assert.ok(csv.includes(`"'=EVIL()"`));
  });
});

describe("Rate Limiting, Document Status & Redirect Safety", () => {
  it("enforces sliding-window request limits", () => {
    resetRateLimitsForTest();
    assert.equal(checkRateLimit("ip:1", 2, 10_000).allowed, true);
    assert.equal(checkRateLimit("ip:1", 2, 10_000).allowed, true);
    assert.equal(checkRateLimit("ip:1", 2, 10_000).allowed, false);
  });

  it("computes document expiration statuses accurately", () => {
    const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
    const inTenDays = new Date(Date.now() + 10 * 86400 * 1000).toISOString().slice(0, 10);
    const inNinetyDays = new Date(Date.now() + 90 * 86400 * 1000).toISOString().slice(0, 10);

    assert.equal(computeDocumentStatus("valid", yesterday), "expired");
    assert.equal(computeDocumentStatus("valid", inTenDays), "expiring_soon");
    assert.equal(computeDocumentStatus("valid", inNinetyDays), "valid");
    assert.equal(computeDocumentStatus("pending_review", yesterday), "pending_review");
    assert.equal(computeDocumentStatus("rejected", inNinetyDays), "rejected");
  });

  it("prevents open-redirect URLs", () => {
    assert.equal(sanitizeRedirectPath("/app/suppliers"), "/app/suppliers");
    assert.equal(sanitizeRedirectPath("https://evil.example"), "/app");
    assert.equal(sanitizeRedirectPath("//evil.example"), "/app");
  });
});
