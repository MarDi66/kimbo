import Image from "next/image";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import type { Profile } from "@/types/database";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  BarChart3,
  ChevronsUpDown,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  PanelLeft,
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
    href: "/dashboard/billing",
    label: "Billing",
    icon: CreditCard,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function AppSidebar({ user, profile }: AppSidebarProps) {
  const displayName = profile?.display_name || profile?.username || "User";
  const initials =
    (profile?.display_name || profile?.username || user.email)?.[0]?.toUpperCase() || "U";

  return (
    <aside className="flex min-h-full flex-col items-start border-r border-base-300 bg-base-200 text-base-content transition-[width] duration-200 is-drawer-close:w-14 is-drawer-open:w-72">
      <div className="w-full border-b border-base-300 px-2 py-3">
        <div className="flex items-center justify-between gap-1">
          <Link href="/dashboard" className="btn btn-ghost justify-start px-2">
            <Image
              src="/kimbo-logo.webp"
              alt="Kimbo Logo"
              width={40}
              height={40}
              className="h-6 w-6"
            />
            <span className="is-drawer-close:hidden text-lg font-semibold">Kimbo</span>
          </Link>

          <label
            htmlFor="dashboard-drawer"
            className="btn btn-ghost btn-square is-drawer-close:ml-2"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="h-4 w-4 transition-transform duration-200 is-drawer-close:rotate-180" />
          </label>
        </div>
      </div>

      <nav className="w-full flex-1">
        <ul className="menu w-full rounded-box">
          <li className="menu-title px-2 is-drawer-close:hidden">
            <span>Workspace</span>
          </li>
          {navItems.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="gap-3 is-drawer-close:tooltip is-drawer-close:tooltip-right"
                data-tip={item.label}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate is-drawer-close:hidden">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <footer className="w-full border-t border-base-300 p-2">
        <details className="dropdown dropdown-top w-full">
          <summary
            className="btn btn-ghost h-auto w-full justify-start px-2 py-2 normal-case is-drawer-close:tooltip is-drawer-close:tooltip-right is-drawer-close:px-0 is-drawer-close:py-0"
            data-tip={displayName}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
              <Avatar className="h-9 w-9 is-drawer-close:rounded-none">
                <AvatarFallback className="bg-base-300">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 text-left is-drawer-close:hidden">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <p className="truncate text-xs text-base-content/70">{user.email}</p>
              </div>
            </div>
            <ChevronsUpDown className="h-4 w-4 opacity-60 is-drawer-close:hidden" />
          </summary>

          <ul className="menu dropdown-content z-1 mt-2 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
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
                <button type="submit" className="flex w-full items-center gap-2 text-error">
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
