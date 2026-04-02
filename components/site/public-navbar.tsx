"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { BrandLink } from "@/components/site/brand-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PublicNavbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route-like interactions (resize past breakpoint)
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 640) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 transition-all duration-300 pointer-events-none">
      <nav
        className={cn(
          "pointer-events-auto flex items-center justify-between transition-all duration-300",
          isScrolled
            ? "mt-4 h-12 w-full max-w-6xl rounded-full border border-border bg-background/50 px-4 shadow-sm backdrop-blur-xl"
            : "mt-0 h-16 w-full max-w-6xl bg-background/80 px-6 backdrop-blur-xl"
        )}
      >
        <BrandLink
          imageClassName={cn(
            "transition-all duration-300",
            isScrolled ? "h-7 w-7" : "h-10 w-10"
          )}
        />

        {/* Desktop */}
        <div className="hidden items-center gap-2 sm:flex">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className={cn(
              "transition-all duration-300",
              isScrolled ? "h-7 px-3 text-xs" : ""
            )}
          >
            <Link href="/blog">Blog</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className={cn(
              "transition-all duration-300",
              isScrolled ? "h-7 px-3 text-xs" : ""
            )}
          >
            <Link href="/pricing">Pricing</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className={cn(
              "transition-all duration-300",
              isScrolled ? "h-7 px-3 text-xs" : ""
            )}
          >
            <Link href="/login">Sign In</Link>
          </Button>
          <Button
            size="sm"
            asChild
            className={cn(
              "transition-all duration-300",
              isScrolled ? "h-7 px-3 text-xs" : ""
            )}
          >
            <Link href="/login">Start free</Link>
          </Button>
          <ThemeToggle />
        </div>

        {/* Mobile hamburger */}
        <Button
          variant="ghost"
          size="icon"
          className="sm:hidden"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <XIcon className="size-5" />
          ) : (
            <ListIcon className="size-5" />
          )}
        </Button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="pointer-events-auto absolute inset-x-4 top-full mt-2 flex flex-col gap-1 rounded-2xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur-xl sm:hidden">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="justify-start"
            onClick={() => setMobileOpen(false)}
          >
            <Link href="/blog">Blog</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="justify-start"
            onClick={() => setMobileOpen(false)}
          >
            <Link href="/pricing">Pricing</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="justify-start"
            onClick={() => setMobileOpen(false)}
          >
            <Link href="/login">Sign In</Link>
          </Button>
          <Button
            size="sm"
            asChild
            className="justify-start"
            onClick={() => setMobileOpen(false)}
          >
            <Link href="/login">Start free</Link>
          </Button>
          <div className="flex items-center sm:px-3 pt-1">
            <ThemeToggle />
          </div>
        </div>
      )}
    </div>
  );
}
