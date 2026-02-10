import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Metadata } from "next";
import { Layers3 } from "lucide-react";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const errorMessage = resolvedSearchParams.error
    ? decodeURIComponent(resolvedSearchParams.error)
    : null;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base-100 px-4">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-200 w-200 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm space-y-8">
        {/* Logo */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-2xl font-bold text-base-content"
          >
            <Image src="/kimbo_logo.webp" alt="Kimbo Logo" width={100} height={100} className="h-16 w-16" />
            Kimbo
          </Link>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="rounded-lg border border-error/50 bg-error/10 p-4">
            <p className="text-sm text-error">{errorMessage}</p>
          </div>
        )}

        {/* Login Form */}
        <LoginForm />

        {/* Footer links */}
        <p className="text-center text-sm text-base-content/70">
          Don&apos;t have an account?{" "}
          <Link
            href="/login"
            className="link link-hover link-primary font-medium no-underline"
          >
            Sign up for free
          </Link>
        </p>
      </div>
    </div>
  );
}
