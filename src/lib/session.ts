import "server-only";
import { cookies } from "next/headers";
import { decrypt, encrypt } from "@/utils/encryptionUtils";
import { Profile } from "@/types";

const SESSION_EXPIRATION_TIME = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function createSession(profile: Profile) {
  const issuedAt = new Date();
  const expiresAt = new Date(Date.now() + SESSION_EXPIRATION_TIME);
  const session = await encrypt({ ...profile, issuedAt, expiresAt });
  const cookieStore = await cookies();

  cookieStore.set("session", session, {
    httpOnly: true,
    secure: true,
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
    secure: true,
    expires: expires,
    sameSite: "lax",
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function getCurrentUser(): Promise<Profile | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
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
