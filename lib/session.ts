const COOKIE_NAME = "inbox_session";
const PEPPER = "idea-inbox-session-v1";

function getPepper(): string {
  return process.env.AUTH_PEPPER ?? "dev-pepper-change-in-production";
}

/** Deterministic session cookie value (no server-side session store). */
export async function deriveSessionCookieValue(sitePassword: string): Promise<string> {
  const salt = getPepper();
  const input = new TextEncoder().encode(`${salt}:${sitePassword}:${PEPPER}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function sessionCookieName(): string {
  return COOKIE_NAME;
}

export async function readSessionValid(cookieValue: string | undefined): Promise<boolean> {
  const sitePassword = process.env.SITE_PASSWORD;
  if (!sitePassword) return true;
  if (!cookieValue) return false;
  const expected = await deriveSessionCookieValue(sitePassword);
  return timingSafeEqualString(cookieValue, expected);
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return out === 0;
}
