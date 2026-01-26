"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type SettingsState = {
  error?: string;
  success?: boolean;
  message?: string;
};

export type UsernameCheckResult = {
  available: boolean;
  error?: string;
};

// Check if a username is available
export async function checkUsernameAvailability(
  username: string,
): Promise<UsernameCheckResult> {
  const trimmedUsername = username.trim();

  if (!trimmedUsername) {
    return { available: false, error: "Username is required" };
  }

  // Validate username format
  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(trimmedUsername)) {
    return {
      available: false,
      error:
        "Username can only contain letters, numbers, hyphens, and underscores",
    };
  }

  if (trimmedUsername.length < 3) {
    return {
      available: false,
      error: "Username must be at least 3 characters",
    };
  }

  if (trimmedUsername.length > 30) {
    return {
      available: false,
      error: "Username must be less than 30 characters",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { available: false, error: "Not authenticated" };
  }

  // Check if username is taken by another user
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", trimmedUsername.toLowerCase())
    .neq("id", user.id)
    .single();

  if (existingProfile) {
    return { available: false, error: "This username is already taken" };
  }

  return { available: true };
}

// Update profile information
export async function updateProfile(
  prevState: SettingsState | null,
  formData: FormData,
): Promise<SettingsState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const username = formData.get("username") as string;
  const trimmedUsername = username.trim();
  const displayName = formData.get("display_name") as string;
  const trimmedDisplayName = displayName.trim();
  const bio = formData.get("bio") as string;
  const trimmedBio = bio.trim();

  if (!trimmedUsername) {
    return { error: "Username is required" };
  }

  // Validate username format
  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(trimmedUsername)) {
    return {
      error:
        "Username can only contain letters, numbers, hyphens, and underscores",
    };
  }

  if (trimmedUsername.length < 3) {
    return { error: "Username must be at least 3 characters" };
  }

  if (trimmedUsername.length > 30) {
    return { error: "Username must be less than 30 characters" };
  }

  // Validate bio length
  if (trimmedBio && trimmedBio.length > 500) {
    return { error: "Bio must be less than 500 characters" };
  }

  // Check if username is already taken
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", trimmedUsername.toLowerCase())
    .neq("id", user.id)
    .single();

  if (existingProfile) {
    return { error: "This username is already taken" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      username: trimmedUsername.toLowerCase(),
      display_name: trimmedDisplayName || null,
      bio: trimmedBio || null,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");

  return {
    success: true,
    message: "Profile updated successfully!",
  };
}

// Update avatar URL
export async function updateAvatar(
  prevState: SettingsState | null,
  formData: FormData,
): Promise<SettingsState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const avatarFile = formData.get("avatar") as File;

  if (!avatarFile || avatarFile.size === 0) {
    return { error: "Please select an image file" };
  }

  // Validate file type
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(avatarFile.type)) {
    return {
      error: "Please upload a valid image file (JPEG, PNG, GIF, or WebP)",
    };
  }

  // Validate file size (max 2MB)
  const maxSize = 2 * 1024 * 1024;
  if (avatarFile.size > maxSize) {
    return { error: "Image must be less than 2MB" };
  }

  // Generate unique filename
  const fileExt = avatarFile.name.split(".").pop();
  const fileName = `${user.id}-${Date.now()}.${fileExt}`;
  const filePath = `avatars/${fileName}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, avatarFile, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    // If bucket doesn't exist or other storage error
    if (uploadError.message.includes("Bucket not found")) {
      return {
        error: "Avatar storage not configured. Please contact support.",
      };
    }
    return { error: uploadError.message };
  }

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(filePath);

  // Update profile with new avatar URL
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      avatar_url: publicUrl,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", user.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");

  return {
    success: true,
    message: "Avatar updated successfully!",
  };
}

// Remove avatar
export async function removeAvatar(): Promise<SettingsState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Get current avatar URL to delete from storage
  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .single<Pick<Profile, "avatar_url">>();

  if (profile?.avatar_url) {
    // Extract file path from URL and delete from storage
    const urlParts = profile.avatar_url.split("/avatars/");
    if (urlParts.length > 1) {
      const filePath = `avatars/${urlParts[1]}`;
      await supabase.storage.from("avatars").remove([filePath]);
    }
  }

  // Update profile to remove avatar URL
  const { error } = await supabase
    .from("profiles")
    .update({
      avatar_url: null,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");

  return {
    success: true,
    message: "Avatar removed successfully!",
  };
}

// Delete account
export async function deleteAccount(): Promise<SettingsState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Delete user's videos (cascades to hybrid_pages via FK)
  const { error: videosError } = await supabase
    .from("videos")
    .delete()
    .eq("user_id", user.id);

  if (videosError) {
    return { error: `Failed to delete videos: ${videosError.message}` };
  }

  // Delete user's profile
  const { error: profileError } = await supabase
    .from("profiles")
    .delete()
    .eq("id", user.id);

  if (profileError) {
    return { error: `Failed to delete profile: ${profileError.message}` };
  }

  // Note: Deleting the auth user requires admin privileges
  // The user will be signed out and their data removed
  // Auth record cleanup may need to be handled separately

  return {
    success: true,
    message: "Account deleted successfully",
  };
}
