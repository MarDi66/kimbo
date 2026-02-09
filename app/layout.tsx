import type { Metadata } from "next";
import Script from "next/script";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Kimbo - Make Your Videos Discoverable by AI",
    template: "%s | Kimbo",
  },
  description:
    "Create AI-optimized mirror pages for your YouTube videos. Get discovered and cited by ChatGPT, Claude, Perplexity, and other AI search engines.",
  keywords: [
    "YouTube SEO",
    "AI search optimization",
    "video discoverability",
    "ChatGPT citations",
    "AI-readable content",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <Script id="theme-init" strategy="beforeInteractive">
          {`try {
            var storedTheme = window.localStorage.getItem("kimbo-theme");
            if (storedTheme === "emerald" || storedTheme === "kimbo") {
              document.documentElement.setAttribute("data-theme", storedTheme);
            }
          } catch (_) {}`}
        </Script>
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
