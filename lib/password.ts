import { createHash, timingSafeEqual } from "node:crypto";

function hashPassword(pw: string): Buffer {
  return createHash("sha256").update(`pw:v1:${pw}`, "utf8").digest();
}

export function verifySitePassword(input: string, sitePassword: string): boolean {
  const a = hashPassword(input);
  const b = hashPassword(sitePassword);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
