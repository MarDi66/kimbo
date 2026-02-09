import { PanelLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { AppSidebar } from "@/components/app-sidebar";
import { PostHogIdentify } from "@/components/analytics/posthog-identify";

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
      <div className="drawer lg:drawer-open">
        <input id="dashboard-drawer" type="checkbox" className="input drawer-toggle" />

        <div className="drawer-content flex min-h-screen flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/60 bg-base-100/95 px-4 backdrop-blur">
            <label
              htmlFor="dashboard-drawer"
              className="label-text btn btn-ghost btn-sm btn-square lg:hidden"
              aria-label="Open sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </label>
            <div className="hidden h-4 w-px bg-border/80 lg:block" />
            <span className="badge text-sm font-medium text-muted-foreground">Dashboard</span>
          </header>

          <main className="flex-1">
            <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>

        <div className="drawer-side z-40">
          <label
            htmlFor="dashboard-drawer"
            aria-label="Close sidebar"
            className="label-text drawer-overlay"
          />
          <AppSidebar user={user} profile={profile} />
        </div>
      </div>
    </>
  );
}
