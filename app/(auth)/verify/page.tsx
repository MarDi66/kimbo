import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeftIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react/ssr";
import { BrandLink } from "@/components/site/brand-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Check your email",
};

export default function VerifyPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 translate-x-1/4 rounded-full bg-muted blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <BrandLink imageClassName="h-14 w-14 rounded-2xl" />
        </div>

        <Card className="border-border/70 bg-card/90 shadow-xl backdrop-blur">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto rounded-2xl bg-primary/10 p-4 text-primary">
              <EnvelopeSimpleIcon className="size-8" weight="duotone" />
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl">Check your email</CardTitle>
              <p className="text-sm text-muted-foreground">
                We&apos;ve sent you a magic link to sign in.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border bg-background/70 p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Click the link in your email to sign in to your account. If you
                don&apos;t see it, check your spam folder.
              </p>
            </div>

            <Button asChild className="h-11 w-full">
              <Link href="/login">
                <ArrowLeftIcon className="size-4" />
                Back to login
              </Link>
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Having trouble?{" "}
          <a
            href="mailto:support@kimbo.ai"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Contact support
          </a>
        </p>
      </div>
    </div>
  );
}
