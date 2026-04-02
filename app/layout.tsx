import type { Metadata } from "next";
import Script from "next/script";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://kimbo.ai",
  ),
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
    "GEO",
    "generative engine optimization",
    "AI citations",
    "video SEO",
    "video to text",
    "AI search engine",
    "LLM discoverability",
    "Perplexity citations",
    "Claude citations",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(inter.variable, jetbrainsMono.variable)}
    >
      <body className="min-h-screen bg-background text-foreground">
        <Script id="theme-init" strategy="beforeInteractive">
          {`try {
            var storedTheme = window.localStorage.getItem("theme");
            var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
            var isDark = storedTheme ? storedTheme === "dark" : prefersDark;
            document.documentElement.classList.toggle("dark", isDark);
          } catch (_) {}`}
        </Script>
        {children}
        <Toaster position="top-center" richColors />
        <Analytics />
      </body>
    </html>
  );
}
