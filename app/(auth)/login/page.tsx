import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; email?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const errorMessage = resolvedSearchParams.error
    ? decodeURIComponent(resolvedSearchParams.error)
    : null;
  const initialEmail = resolvedSearchParams.email
    ? decodeURIComponent(resolvedSearchParams.email)
    : "";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base-100 px-4">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-200 w-200 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm space-y-8">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-2xl font-bold text-base-content"
          >
            <Image src="/kimbo_logo.webp" alt="Kimbo Logo" width={100} height={100} className="h-16 w-16" />
            Kimbo
          </Link>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-error/50 bg-error/10 p-4">
            <p className="text-sm text-error">{errorMessage}</p>
          </div>
        )}

        <LoginForm initialEmail={initialEmail} />

        <p className="text-center text-sm text-base-content/70">
          New here? Use the same email OTP flow to create your account.
        </p>
      </div>
    </div>
  );
}
