import Link from "next/link"
import Image from "next/image"
import type { User } from "@supabase/supabase-js"
import type { Profile } from "@/types/database"
import { signOut } from "@/app/(auth)/actions"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  BarChart3,
  ChevronsUpDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
  User as UserIcon,
  Video,
} from "lucide-react"

type AppSidebarProps = {
  user: User
  profile: Pick<Profile, "username" | "display_name"> | null
}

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
    href: "/dashboard/analytics/dashboard",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
  },
]

export function AppSidebar({ user, profile }: AppSidebarProps) {
  const initials =
    (profile?.display_name || profile?.username || user.email)?.[0]?.toUpperCase() ||
    "U"

  return (
    <Sidebar>
      <SidebarHeader>
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/kimbo_logo.webp"
            alt="Kimbo Logo"
            width={40}
            height={40}
            className="h-6 w-6"
          />
          <span className="text-lg font-semibold text-sidebar-foreground group-data-[state=collapsed]/sidebar:sr-only">
            Kimbo
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild>
                  <Link href={item.href} className="gap-3">
                    <item.icon className="h-4 w-4" />
                    <span className="truncate group-data-[state=collapsed]/sidebar:sr-only">
                      {item.label}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="justify-between">
                  <span className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 group-data-[state=collapsed]/sidebar:hidden">
                      <span className="block truncate text-sm font-medium">
                        {profile?.display_name || profile?.username || "User"}
                      </span>
                      <span className="block truncate text-xs text-sidebar-foreground/60">
                        {user.email}
                      </span>
                    </span>
                  </span>
                  <ChevronsUpDown className="h-4 w-4 text-sidebar-foreground/60 group-data-[state=collapsed]/sidebar:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings" className="cursor-pointer">
                    <UserIcon className="h-4 w-4" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    href={`/${profile?.username || ""}`}
                    target="_blank"
                    className="cursor-pointer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View Public Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <form action={signOut} className="w-full">
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 text-destructive"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </form>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
