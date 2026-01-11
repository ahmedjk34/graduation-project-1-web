"use server";
import { createSession, deleteSession } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function emailSignIn(email: string, password: string) {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("email", email)
    .single();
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

export async function googleSignIn() {}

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
