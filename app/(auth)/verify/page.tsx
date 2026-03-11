import Link from "next/link";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { VerifyOtpForm } from "@/components/auth/verify-otp-form";

export const metadata: Metadata = {
  title: "Verify your code",
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const initialEmail = resolvedSearchParams.email
    ? decodeURIComponent(resolvedSearchParams.email)
    : "";

  if (!initialEmail) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base-100 px-4">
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

        <VerifyOtpForm initialEmail={initialEmail} />

        <Link href={`/login?email=${encodeURIComponent(initialEmail)}`} className="btn h-11 w-full">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to email
        </Link>

        <p className="text-center text-sm text-base-content/70">
          Having trouble?{" "}
          <a
            href="mailto:support@kimbo.ai"
            className="link link-hover link-primary font-medium no-underline"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}
