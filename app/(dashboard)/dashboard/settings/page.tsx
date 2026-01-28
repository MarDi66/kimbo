import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { ProfileForm } from "@/components/settings/profile-form";
import { AvatarUpload } from "@/components/settings/avatar-upload";
import { DangerZone } from "@/components/settings/danger-zone";
import { YoutubeConnectionCard } from "@/components/settings/youtube-connection-card";

export const metadata: Metadata = {
  title: "Settings | Kimbo",
  description: "Manage your profile and account settings",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ youtube_error?: string }>;
}) {
  const searchParamsData = await searchParams;
  const youtubeError = searchParamsData?.youtube_error;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile) {
    redirect("/login");
  }

  const { data: youtubeConnection } = await supabase
    .from("youtube_accounts")
    .select("channel_id, channel_title, scopes")
    .eq("user_id", user.id)
    .maybeSingle<{
      channel_id: string | null;
      channel_title: string | null;
      scopes: string[] | null;
    }>();

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Manage your profile and account preferences
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg
            className="mr-1.5 h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Dashboard
        </Link>
      </div>

      {/* Account Info Card */}
      <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Signed in as</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </div>

      {youtubeError ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {youtubeError === "missing_scopes"
            ? "YouTube connection failed: required permissions were not granted. Please reconnect and allow all requested scopes."
            : youtubeError === "invalid_state"
              ? "YouTube connection failed: session expired. Please try again."
              : youtubeError === "missing_oauth"
                ? "YouTube connection failed: OAuth client is not configured."
                : youtubeError === "callback_failed"
                  ? "YouTube connection failed: insufficient permissions or an expired token. Please reconnect and approve all permissions."
                  : "YouTube connection failed. Please try again."}
        </div>
      ) : null}

      {/* Profile Picture */}
      <AvatarUpload profile={profile} />

      {/* YouTube Connection */}
      <YoutubeConnectionCard connection={youtubeConnection || null} />

      {/* Profile Information */}
      <ProfileForm profile={profile} />

      {/* Danger Zone */}
      <DangerZone username={profile.username} />
    </div>
  );
}
