"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BrandLink } from "@/components/site/brand-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PublicNavbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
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

        <div className="flex items-center gap-2">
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
      </nav>
    </div>
  );
}
