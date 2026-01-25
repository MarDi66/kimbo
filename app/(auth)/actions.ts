"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type AuthState = {
  error?: string;
  success?: boolean;
  message?: string;
};

export async function loginWithOtp(
  prevState: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const supabase = await createClient();
  const email = formData.get("email") as string;

  if (!email) {
    return { error: "Email is required" };
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { error: "Please enter a valid email address" };
  }

  // Get the actual host from headers to handle any port
  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const redirectUrl = `${protocol}://${host}/api/auth/callback`;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectUrl,
    },
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success: true,
    message: "Check your email for the magic link!",
  };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfile(
  prevState: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const username = formData.get("username") as string;
  const displayName = formData.get("display_name") as string;

  if (!username) {
    return { error: "Username is required" };
  }

  // Validate username format (alphanumeric, hyphens, underscores only)
  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(username)) {
    return {
      error:
        "Username can only contain letters, numbers, hyphens, and underscores",
    };
  }

  if (username.length < 3) {
    return { error: "Username must be at least 3 characters" };
  }

  if (username.length > 30) {
    return { error: "Username must be less than 30 characters" };
  }

  // Check if username is already taken (by another user)
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .neq("id", user.id)
    .single();

  if (existingProfile) {
    return { error: "This username is already taken" };
  }

  const updateData: Partial<Profile> = {
    username: username.toLowerCase(),
    display_name: displayName || null,
  };

  const { error } = await supabase
    .from("profiles")
    .update(updateData as never)
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return {
    success: true,
    message: "Profile updated successfully!",
  };
}
