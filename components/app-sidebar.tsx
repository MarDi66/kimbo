"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowSquareOutIcon,
  CaretUpDownIcon,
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
        "flex h-full min-h-screen flex-col overflow-y-auto overscroll-contain border-r border-border bg-background/95 px-4 pb-4 backdrop-blur",
        className,
      )}
    >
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
                  (item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href))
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

      <footer>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card/60 p-3 transition-colors hover:bg-accent focus-visible:outline-none"
          >
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 text-left">
              <p className="truncate text-sm font-medium">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
            <CaretUpDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent side="top" sideOffset={8} className="w-56 rounded-xl">
            <DropdownMenuItem render={<Link href="/dashboard/settings" onClick={onNavigate} />}>
              <UserIcon className="size-4" />
              Profile settings
            </DropdownMenuItem>

            {profile?.username ? (
              <DropdownMenuItem
                render={
                  <Link
                    href={`/${profile.username}`}
                    target="_blank"
                    onClick={onNavigate}
                  />
                }
              >
                <ArrowSquareOutIcon className="size-4" />
                View public profile
              </DropdownMenuItem>
            ) : null}

            <DropdownMenuSeparator />

            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                const form = document.createElement("form");
                form.method = "POST";
                form.action = "/api/auth/sign-out";
                document.body.appendChild(form);
                signOut();
              }}
            >
              <SignOutIcon className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </footer>
    </aside>
  );
}
