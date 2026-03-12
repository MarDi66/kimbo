"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { SidebarSimpleIcon, XIcon } from "@phosphor-icons/react";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const sectionLabels: Record<string, string> = {
  videos: "Videos",
  analytics: "Analytics",
  billing: "Billing",
  settings: "Settings",
};

function useSectionTitle() {
  const pathname = usePathname();
  const segment = pathname.split("/")[2];
  return segment ? (sectionLabels[segment] ?? "Dashboard") : "Dashboard";
}

type DashboardShellProps = {
  user: User;
  profile: Pick<Profile, "username" | "display_name"> | null;
  children: React.ReactNode;
};

export function DashboardShell({
  user,
  profile,
  children,
}: DashboardShellProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const sectionTitle = useSectionTitle();

  return (
    <div className="fixed inset-0 bg-background">
      <div className="flex h-full">
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-72">
          <AppSidebar user={user} profile={profile} />
        </div>

        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden lg:ml-72">
          <header className="shrink-0 border-b border-border bg-background/80 backdrop-blur">
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label="Open navigation"
                >
                  <SidebarSimpleIcon className="size-5" />
                </Button>
                <p className="text-lg font-semibold tracking-tight">{sectionTitle}</p>
              </div>

              <ThemeToggle />
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>

      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity lg:hidden",
          isMobileSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setIsMobileSidebarOpen(false)}
      />

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-full max-w-72 transition-transform duration-200 ease-out lg:hidden",
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-end px-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <XIcon className="size-5" />
          </Button>
        </div>
        <AppSidebar
          user={user}
          profile={profile}
          onNavigate={() => setIsMobileSidebarOpen(false)}
          className="h-[calc(100vh-4rem)] rounded-r-2xl border-r border-border shadow-xl"
        />
      </div>
    </div>
  );
}
