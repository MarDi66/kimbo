import type { ReactNode } from "react";
import { PublicNavbar } from "@/components/site/public-navbar";
import { PublicFooter } from "@/components/site/public-footer";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      {/* <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-linear-to-b from-primary/8 via-background to-transparent" /> */}
      <PublicNavbar />
      <main className="relative flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
