import type { ReactNode } from "react";
import { PublicNavbar } from "@/components/site/public-navbar";
import { PublicFooter } from "@/components/site/public-footer";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-base-100">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
