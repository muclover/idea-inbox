"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySitePassword } from "@/lib/password";
import { deriveSessionCookieValue, sessionCookieName } from "@/lib/session";

export async function login(formData: FormData) {
  const sitePassword = process.env.SITE_PASSWORD;
  if (!sitePassword) {
    redirect("/");
  }

  const password = String(formData.get("password") ?? "");
  const nextRaw = String(formData.get("next") ?? "/");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  if (!verifySitePassword(password, sitePassword)) {
    const qs = new URLSearchParams({ error: "1", next });
    redirect(`/login?${qs.toString()}`);
  }

  const token = await deriveSessionCookieValue(sitePassword);
  const jar = await cookies();
  jar.set(sessionCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });

  redirect(next);
}

export async function logout() {
  const jar = await cookies();
  jar.delete(sessionCookieName());
  redirect("/login");
}
