import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const navItems = [
  { href: "/videos", label: "Videos" },
  { href: "/pricing", label: "Pricing" },
  { href: "/login", label: "Log in" },
];

export function PublicNavbar() {
  return (
    <header className="border-b border-base-300 bg-base-100/95 backdrop-blur">
      <div className="navbar mx-auto max-w-6xl px-4">
        <div className="navbar-start">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold">
            <Image
              src="/kimbo_logo.webp"
              alt="Kimbo Logo"
              width={100}
              height={100}
              className="h-16 w-16"
            />
            <span>Kimbo</span>
          </Link>
        </div>

        <div className="navbar-center hidden md:flex">
          <ul className="menu menu-horizontal px-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="navbar-end gap-2">
          <ThemeToggle />

          <div className="dropdown dropdown-end md:hidden">
            <button tabIndex={0} className="btn btn-ghost btn-square" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <ul
              tabIndex={0}
              className="menu dropdown-content z-1 mt-3 w-40 rounded-box border border-base-300 bg-base-100 p-2 shadow"
            >
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
