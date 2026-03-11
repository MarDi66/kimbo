"use client";

import Link from "next/link";
import { useState } from "react";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { BrandLink } from "@/components/site/brand-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/videos", label: "Videos" },
  { href: "/pricing", label: "Pricing" },
  { href: "/login", label: "Log in" },
];

export function PublicNavbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <BrandLink />

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Button key={item.href} variant="ghost" asChild className="px-3">
                <Link href={item.href}>{item.label}</Link>
              </Button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <Button asChild>
                <Link href="/login">Start free</Link>
              </Button>
            </div>

            <ThemeToggle />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              onClick={() => setIsOpen((open) => !open)}
            >
              {isOpen ? <XIcon className="size-5" /> : <ListIcon className="size-5" />}
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 md:hidden",
            isOpen ? "grid-rows-[1fr] pb-4 opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="rounded-2xl border border-border bg-card/80 p-2 shadow-sm backdrop-blur">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className="flex rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {item.label}
                </Link>
              ))}

              <div className="mt-2 border-t border-border pt-2">
                <Button className="w-full" asChild>
                  <Link href="/login" onClick={() => setIsOpen(false)}>
                    Start free
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
