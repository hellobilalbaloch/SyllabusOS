"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/app/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  success?: string;
} | null;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mapLoginError(message: string): string {
  const normalized = message.toLowerCase();

  if (
    normalized.includes("invalid login credentials") ||
    normalized.includes("invalid credentials")
  ) {
    return "Incorrect email or password. Please check both and try again.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email address before logging in.";
  }

  if (
    normalized.includes("too many requests") ||
    normalized.includes("rate limit")
  ) {
    return "Too many login attempts. Please wait a moment and try again.";
  }

  if (normalized.includes("network") || normalized.includes("fetch")) {
    return "Network issue while signing in. Please check your connection and try again.";
  }

  return "Could not log you in right now. Please try again.";
}

function mapSignupError(message: string): string {
  const normalized = message.toLowerCase();

  if (
    normalized.includes("already registered") ||
    normalized.includes("already exists") ||
    normalized.includes("user already")
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }

  if (normalized.includes("password") && normalized.includes("weak")) {
    return "Password is too weak. Use at least 8 characters with a mix of letters and numbers.";
  }

  if (
    normalized.includes("too many requests") ||
    normalized.includes("rate limit")
  ) {
    return "Too many signup attempts. Please wait a moment and try again.";
  }

  if (normalized.includes("invalid email")) {
    return "Please enter a valid email address.";
  }

  if (normalized.includes("network") || normalized.includes("fetch")) {
    return "Network issue while creating your account. Please try again.";
  }

  return "Could not create your account right now. Please try again.";
}

export async function login(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!email && !password) {
    return { error: "Please enter both your email and password." };
  }

  if (!email) {
    return { error: "Please enter your email address." };
  }

  if (!isValidEmail(email)) {
    return {
      error: "Please enter a valid email address (for example, name@example.com).",
    };
  }

  if (!password) {
    return { error: "Please enter your password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: mapLoginError(error.message) };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signup(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = formData.get("email")?.toString().trim().toLowerCase() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!email && !password) {
    return { error: "Please enter your email and choose a password." };
  }

  if (!email) {
    return { error: "Please enter your email address." };
  }

  if (!isValidEmail(email)) {
    return {
      error: "Please enter a valid email address (for example, name@example.com).",
    };
  }

  if (!password) {
    return { error: "Please create a password." };
  }

  if (password.length < 8) {
    return { error: "Password cannot be less than 8 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: mapSignupError(error.message) };
  }

  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      error: "An account with this email already exists. Try logging in instead.",
    };
  }

  revalidatePath("/", "layout");
  return {
    success: `A confirmation message has been sent to ${email}. Please check your inbox (and spam folder) to confirm your account.`,
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/login");
}