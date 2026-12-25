/**
 * Validates that state-changing API requests originate from the same host
 * as the application (defense-in-depth alongside HttpOnly + SameSite cookies).
 */
export function isTrustedRequestOrigin(params: {
  method: string;
  originHeader: string | null;
  hostHeader: string | null;
  allowedAppUrl?: string | null;
}): boolean {
  const method = params.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  // Non-browser server-to-server requests (e.g., cron with Bearer token) omit Origin
  if (!params.originHeader) {
    return true;
  }

  try {
    const originHost = new URL(params.originHeader).host.toLowerCase();
    if (params.hostHeader && originHost === params.hostHeader.toLowerCase()) {
      return true;
    }
    if (params.allowedAppUrl) {
      const allowedHost = new URL(params.allowedAppUrl).host.toLowerCase();
      if (originHost === allowedHost) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}
