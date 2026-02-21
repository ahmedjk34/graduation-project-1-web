"use server";
import { createSession, deleteSession } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import { verifyGoogleIdTokenAndNajah } from "@/lib/google/token";
import { Profile } from "@/types";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function emailSignIn(email: string, password: string) {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("email", email)
    .maybeSingle();
  if (error) {
    throw new Error("Error signing in: " + error.message);
  }
  if (!data) {
    throw new Error("User not found");
  }
  const isValid = await bcrypt.compare(password, data.password);
  if (!isValid) {
    throw new Error("Invalid password");
  }

  await createSession(data);
  // Redirect handled by client-side navigation
}

export async function emailSignUp(
  email: string,
  password: string,
  fullName: string,
  role: string = "student"
) {
  const supabase = await createAnonClient();
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(password, salt);
  const { data, error } = await supabase
    .from("profiles")
    .insert({
      email,
      password: hashedPassword,
      full_name: fullName,
      role: role,
    })
    .select()
    .single();

  if (error) {
    throw new Error("Error signing up: " + error.message);
  }

  if (!data) {
    throw new Error("Error signing up, no data returned");
  }

  await createSession(data);
  // Redirect handled by client-side navigation
}

export async function logout() {
  await deleteSession();
  // Redirect handled by client-side navigation
}

export async function isEmailTiedToAccount(email: string) {
  if (!email) return false;
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();
  if (error) {
    throw new Error(
      "Error checking if email is tied to account: " + error.message
    );
  }
  return data ? true : false;
}

export async function resetPassword(email: string, password: string) {
  if (!email || !password) {
    throw new Error("Email and password are required");
  }
  const supabase = await createAnonClient();
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  const hashedPassword = await bcrypt.hash(password, salt);
  const { data, error } = await supabase
    .from("profiles")
    .update({ password: hashedPassword })
    .eq("email", email)
    .select()
    .single();
  if (error) {
    throw new Error("Error resetting password: " + error.message);
  }
  return data;
}

// Google Auth Functions

export async function findProfileByGoogleSub(
  sub: string
): Promise<Profile | null> {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("google_sub", sub)
    .maybeSingle();

  if (error) {
    throw new Error(`Error finding profile by google_sub: ${error.message}`);
  }

  return data as Profile | null;
}

// This is the result of a thought I had, here it's like "what if the user wants to link their google account to their account?"
// Will probably add something like this in a "profile settings" page in the future.
export async function linkGoogleSubToProfile(
  profileId: string,
  sub: string
): Promise<Profile> {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ google_sub: sub })
    .eq("id", profileId)
    .select()
    .single();

  if (error) {
    throw new Error(`Error linking Google sub: ${error.message}`);
  }

  if (!data) {
    throw new Error("Error linking Google sub: no data returned");
  }

  return data as Profile;
}

export async function createProfileWithGoogle(data: {
  email: string;
  full_name: string;
  avatar_url?: string | null;
  google_sub: string;
}): Promise<Profile> {
  const supabase = await createAnonClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .insert({
      email: data.email.toLowerCase(),
      full_name: data.full_name,
      avatar_url: data.avatar_url || null,
      google_sub: data.google_sub,
      role: "student", // Default role for new Google signups
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Error creating profile: ${error.message}`);
  }

  if (!profile) {
    throw new Error("Error creating profile: no data returned");
  }

  return profile as Profile;
}

// Google sign in with ID token
// A 4 layer system
// 1. Verify Google token and Najah domain
// 2. Try to find profile by google_sub (already linked account) [RETURN]
// 3. Try to find profile by email and link Google account [RETURN]
// 4. Create new profile with Google data
export async function googleSignIn(idToken: string) {
  // LAYER1: Verify Google token and Najah domain
  const payload = await verifyGoogleIdTokenAndNajah(idToken);

  const email = payload.email as string;
  const sub = payload.sub as string;
  const name = payload.name as string;
  const picture = payload.picture as string;

  //LAYER2: Try to find profile by google_sub (already linked account)
  let profile = await findProfileByGoogleSub(sub);
  if (profile) {
    await createSession(profile);
    return profile;
  }

  // LAYER3: Try to find profile by email and link Google account
  const existingProfile = await isEmailTiedToAccount(email);
  if (existingProfile) {
    const supabase = await createAnonClient();
    const { data: emailProfile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !emailProfile) {
      throw new Error("Error finding existing profile by email");
    }

    profile = await linkGoogleSubToProfile(emailProfile.id, sub);
    await createSession(profile);
    return profile;
  }

  // LAYER4: Create new profile with Google data
  profile = await createProfileWithGoogle({
    email,
    full_name: name || email.split("@")[0],
    avatar_url: picture || null,
    google_sub: sub,
  });

  await createSession(profile);
  return profile;
}
