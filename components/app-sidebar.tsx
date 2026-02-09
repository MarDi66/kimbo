import Image from "next/image";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  BarChart3,
  ChevronsUpDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
  User as UserIcon,
  Video,
} from "lucide-react";

type AppSidebarProps = {
  user: User;
  profile: Pick<Profile, "username" | "display_name"> | null;
};

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/videos",
    label: "Videos",
    icon: Video,
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function AppSidebar({ user, profile }: AppSidebarProps) {
  const initials =
    (profile?.display_name || profile?.username || user.email)?.[0]?.toUpperCase() ||
    "U";

  return (
    <aside className="flex min-h-full w-72 flex-col border-r border-base-300 bg-base-200 text-base-content">
      <header className="flex h-14 items-center border-b border-base-300 px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/kimbo_logo.webp"
            alt="Kimbo Logo"
            width={40}
            height={40}
            className="h-6 w-6"
          />
          <span className="badge text-lg font-semibold">Kimbo</span>
        </Link>
      </header>

      <nav className="flex-1 p-3">
        <ul className="menu gap-1 rounded-box bg-base-100/30 p-2">
          <li className="menu-title px-2">
            <span>Workspace</span>
          </li>
          {navItems.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="gap-3">
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <footer className="border-t border-base-300 p-3">
        <details className="dropdown dropdown-top w-full">
          <summary className="btn btn-ghost h-auto w-full justify-between px-2 py-2 normal-case">
            <span className="badge flex min-w-0 items-center gap-3 overflow-hidden">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-base-300">{initials}</AvatarFallback>
              </Avatar>
              <span className="badge min-w-0 text-left">
                <span className="badge block truncate text-sm font-medium">
                  {profile?.display_name || profile?.username || "User"}
                </span>
                <span className="badge block truncate text-xs opacity-70">{user.email}</span>
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 opacity-60" />
          </summary>

          <ul className="menu dropdown-content z-[1] mt-2 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
            <li className="menu-title px-2 py-1">
              <span>My Account</span>
            </li>
            <li>
              <Link href="/dashboard/settings" className="gap-2">
                <UserIcon className="h-4 w-4" />
                Profile Settings
              </Link>
            </li>
            <li>
              <Link href={`/${profile?.username || ""}`} target="_blank" className="gap-2">
                <ExternalLink className="h-4 w-4" />
                View Public Profile
              </Link>
            </li>
            <li>
              <form action={signOut}>
                <button type="submit" className="btn flex w-full items-center gap-2 text-error">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </form>
            </li>
          </ul>
        </details>
      </footer>
    </aside>
  );
}
