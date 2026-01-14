import "server-only";
import { cookies } from "next/headers";
import { headers } from "next/headers";
import { decrypt, encrypt } from "@/utils/encryptionUtils";
import { Profile } from "@/types";
import { JWTResetPassword } from "@/types/serviceTypes";

const SESSION_EXPIRATION_TIME = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function createSession(profile: Profile) {
  const issuedAt = new Date();
  const expiresAt = new Date(Date.now() + SESSION_EXPIRATION_TIME);
  const session = await encrypt({ ...profile, issuedAt, expiresAt });
  const cookieStore = await cookies();

  cookieStore.set("session", session, {
    httpOnly: true,
    secure: false,
    expires: expiresAt,
    sameSite: "lax", // same site, we don't use a separate server
    path: "/",
  });
}

export async function updateSession() {
  const session = (await cookies()).get("session")?.value;
  const payload = await decrypt(session);

  if (!session || !payload) {
    return null;
  }

  const expires = new Date(Date.now() + SESSION_EXPIRATION_TIME);

  const cookieStore = await cookies();
  cookieStore.set("session", session, {
    httpOnly: true,
    secure: false,
    expires: expires,
    sameSite: "lax",
    path: "/",
  });
}

function parseBearerToken(authorization: string | null): string | null {
  if (!authorization) return null;
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

// Mobile-friendly auth: allow `Authorization: Bearer <token>` as an alternative to cookies.
// Token is the same encrypted session payload used for cookies.
export async function getCurrentUser(): Promise<Profile | null> {
  // 1) Cookie-based session (web)
  const cookieStore = await cookies();
  const cookieSession = cookieStore.get("session")?.value;

  // 2) Bearer token session (mobile)
  const bearer = parseBearerToken((await headers()).get("authorization"));
  const session = cookieSession || bearer;

  if (!session) return null;

  try {
    const data = await decrypt(session);
    if (!data) return null;
    return {
      id: data.id,
      role: data.role,
      full_name: data.full_name,
      email: data.email,
      avatar_url: data.avatar_url,
      bio: data.bio,
      last_active: data.last_active,
    } as Profile;
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function generateResetPasswordToken(email: string) {
  const issuedAt = new Date();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1H
  const resetToken = await encrypt({ email, issuedAt, expiresAt });
  return resetToken;
}

export async function verifyResetPasswordToken(token: string) {
  const payload = await decrypt(token);
  if (!payload) return null;
  if ((payload as JWTResetPassword).expiresAt < new Date()) return null;
  return payload;
}
