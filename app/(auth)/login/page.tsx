import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { Metadata } from "next";
import { BrandLink } from "@/components/site/brand-link";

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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 translate-x-1/4 rounded-full bg-muted blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <BrandLink className="text-center" imageClassName="h-14 w-14 rounded-2xl" />
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3">
            <p className="text-sm text-destructive">{errorMessage}</p>
          </div>
        )}

        <LoginForm />

        <p className="text-center text-sm text-muted-foreground">
          We&apos;ll email you a one-time code so you can sign in without a password.{" "}
          <Link href="/" className="font-medium text-foreground underline-offset-4 hover:underline">
            Back to homepage
          </Link>
        </p>
      </div>
    </div>
  );
}
