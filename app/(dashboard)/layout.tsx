import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { PostHogIdentify } from "@/components/analytics/posthog-identify";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .single<Pick<Profile, "username" | "display_name">>();

  return (
    <>
      <PostHogIdentify
        userId={user.id}
        username={profile?.username || null}
        displayName={profile?.display_name || null}
      />
      <DashboardShell user={user} profile={profile}>
        {children}
      </DashboardShell>
    </>
  );
}
