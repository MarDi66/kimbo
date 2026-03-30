import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { ProfileForm } from "@/components/settings/profile-form";
import { AvatarUpload } from "@/components/settings/avatar-upload";
import { DangerZone } from "@/components/settings/danger-zone";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Settings | Kimbo",
  description: "Manage your profile and account settings",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Manage your profile and account preferences.
          </p>
        </div>
        <Link
          href="/dashboard"
          className={cn(buttonVariants({ variant: "ghost" }), "w-full sm:w-auto")}
        >
          <ArrowLeftIcon className="mr-1.5 h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card/70 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <EnvelopeSimpleIcon className="h-5 w-5" weight="duotone" />
          </div>
          <div>
            <p className="text-sm font-medium">Signed in as</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </div>

      <AvatarUpload profile={profile} />
      <ProfileForm profile={profile} />
      <DangerZone username={profile.username} />
    </div>
  );
}
