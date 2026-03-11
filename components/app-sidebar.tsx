"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BrandLink } from "@/components/site/brand-link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowSquareOutIcon,
  ChartBarIcon,
  CreditCardIcon,
  GearSixIcon,
  SignOutIcon,
  SquaresFourIcon,
  UserIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react";

type AppSidebarProps = {
  user: User;
  profile: Pick<Profile, "username" | "display_name"> | null;
  onNavigate?: () => void;
  className?: string;
};

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: SquaresFourIcon,
  },
  {
    href: "/dashboard/videos",
    label: "Videos",
    icon: VideoCameraIcon,
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: ChartBarIcon,
  },
  {
    href: "/dashboard/billing",
    label: "Billing",
    icon: CreditCardIcon,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: GearSixIcon,
  },
];

export function AppSidebar({
  user,
  profile,
  onNavigate,
  className,
}: AppSidebarProps) {
  const pathname = usePathname();
  const displayName = profile?.display_name || profile?.username || "User";
  const initials =
    (profile?.display_name || profile?.username || user.email)?.[0]?.toUpperCase() || "U";

  return (
    <aside
      className={cn(
        "flex h-full min-h-screen flex-col overflow-y-auto border-r border-border bg-background/95 px-4 pb-4 pt-3 backdrop-blur lg:min-h-screen",
        className,
      )}
    >
      <div className="border-b border-border pb-4">
        <BrandLink href="/dashboard" imageClassName="h-11 w-11 rounded-2xl" />
      </div>

      <nav className="flex-1 py-6">
        <div className="mb-3 px-3 text-[0.65rem] font-medium uppercase tracking-[0.24em] text-muted-foreground">
          Workspace
        </div>
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors",
                  pathname === item.href
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <footer className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Link
            href="/dashboard/settings"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <UserIcon className="size-4" />
            Profile settings
          </Link>

          {profile?.username ? (
            <Link
              href={`/${profile.username}`}
              target="_blank"
              onClick={onNavigate}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <ArrowSquareOutIcon className="size-4" />
              View public profile
            </Link>
          ) : null}

          <form action={signOut}>
            <Button type="submit" variant="ghost" className="w-full justify-start px-3">
              <SignOutIcon className="size-4" />
              Sign out
            </Button>
          </form>
        </div>
      </footer>
    </aside>
  );
}
