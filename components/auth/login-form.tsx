"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { loginWithOtp, type AuthState } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";

type LoginStep = "email" | "otp";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [state, formAction, isSendingOtp] = useActionState<AuthState | null, FormData>(
    loginWithOtp,
    null,
  );

  useEffect(() => {
    if (state?.error) {
      toast.error(state.error);
    }
    if (state?.success) {
      toast.success(state.message || "We sent a 6-digit code to your email address.");
      setOtp("");
      setOtpError(null);
      setStep("otp");
    }
  }, [state]);

  async function handleOtpSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim();
    const normalizedOtp = otp.trim();

    if (!normalizedEmail) {
      setOtpError("Enter your email address first.");
      setStep("email");
      return;
    }

    if (normalizedOtp.length !== 6) {
      setOtpError("Enter the 6-digit code from your email.");
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: normalizedOtp,
        type: "email",
      });

      if (error) {
        console.error("Failed to verify login OTP:", error);
        setOtpError(error.message);
        toast.error(error.message);
        return;
      }

      toast.success("Signed in successfully.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Unexpected OTP verification error:", error);
      const message = "We couldn't verify that code. Please try again.";
      setOtpError(message);
      toast.error(message);
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  function handleBackToEmail() {
    if (isVerifyingOtp) {
      return;
    }

    setOtp("");
    setOtpError(null);
    setStep("email");
  }

  return (
    <Card className="w-full border-border/70 bg-card/90 shadow-xl backdrop-blur">
      <CardHeader className="space-y-2 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
          {step === "email" ? "Step 1 of 2" : "Step 2 of 2"}
        </p>
        <CardTitle className="text-2xl">
          {step === "email" ? "Welcome back" : "Enter your code"}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {step === "email"
            ? "Enter your email and we’ll send a 6-digit code to sign in."
            : `We sent a 6-digit code to ${email}.`}
        </p>
      </CardHeader>
      <CardContent>
        {step === "email" ? (
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Your email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                disabled={isSendingOtp}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11"
              />
            </div>
            <Button
              type="submit"
              className="h-11 w-full"
              disabled={isSendingOtp}
            >
              {isSendingOtp ? (
                <>
                  <SpinnerGapIcon className="h-4 w-4 animate-spin" />
                  Sending code...
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification code</Label>
              <InputOTP
                id="otp"
                maxLength={6}
                value={otp}
                onChange={(value) => {
                  setOtp(value);
                  if (otpError) {
                    setOtpError(null);
                  }
                }}
                pattern={REGEXP_ONLY_DIGITS}
                autoComplete="one-time-code"
                inputMode="numeric"
                autoFocus
                disabled={isVerifyingOtp}
                aria-invalid={Boolean(otpError)}
                containerClassName="justify-center"
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} className={otpError ? "border-destructive" : ""} />
                  <InputOTPSlot index={1} className={otpError ? "border-destructive" : ""} />
                  <InputOTPSlot index={2} className={otpError ? "border-destructive" : ""} />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} className={otpError ? "border-destructive" : ""} />
                  <InputOTPSlot index={4} className={otpError ? "border-destructive" : ""} />
                  <InputOTPSlot index={5} className={otpError ? "border-destructive" : ""} />
                </InputOTPGroup>
              </InputOTP>
              <p className={`text-sm ${otpError ? "text-destructive" : "text-muted-foreground"}`}>
                {otpError || "Paste the code from your email or type it manually."}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:flex-1"
                onClick={handleBackToEmail}
                disabled={isVerifyingOtp}
              >
                <ArrowLeftIcon className="size-4" />
                Back
              </Button>
              <Button
                type="submit"
                className="h-11 w-full sm:flex-1"
                disabled={isVerifyingOtp || otp.length !== 6}
              >
                {isVerifyingOtp ? (
                  <>
                    <SpinnerGapIcon className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify code"
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
