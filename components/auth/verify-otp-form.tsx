"use client";

import type { ClipboardEvent, KeyboardEvent } from "react";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { requestEmailOtp, type AuthState, verifyEmailOtp } from "@/app/(auth)/actions";

const OTP_LENGTH = 6;

type VerifyOtpFormProps = {
  initialEmail?: string;
};

export function VerifyOtpForm({ initialEmail = "" }: VerifyOtpFormProps) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [verifyState, verifyAction, verifyPending] = useActionState<AuthState | null, FormData>(
    verifyEmailOtp,
    null
  );
  const [resendState, resendAction, resendPending] = useActionState<AuthState | null, FormData>(
    requestEmailOtp,
    null
  );

  useEffect(() => {
    if (verifyState?.error) {
      toast.error(verifyState.error);
    }

    if (verifyState?.success) {
      toast.success(verifyState.message || "You are now signed in.");
      router.replace("/dashboard");
    }
  }, [router, verifyState]);

  useEffect(() => {
    if (resendState?.error) {
      toast.error(resendState.error);
    }

    if (resendState?.success) {
      toast.success(resendState.message || "We sent a new 6-digit code.");
    }
  }, [resendState]);

  function updateDigits(nextDigits: string[]) {
    setDigits(nextDigits.slice(0, OTP_LENGTH));
  }

  function handleDigitChange(index: number, value: string) {
    const nextValue = value.replace(/\D/g, "");

    if (!nextValue) {
      const nextDigits = [...digits];
      nextDigits[index] = "";
      updateDigits(nextDigits);
      return;
    }

    const nextDigits = [...digits];

    for (let offset = 0; offset < nextValue.length; offset += 1) {
      const targetIndex = index + offset;
      if (targetIndex >= OTP_LENGTH) {
        break;
      }

      nextDigits[targetIndex] = nextValue[offset];
    }

    updateDigits(nextDigits);

    const nextIndex = Math.min(index + nextValue.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pastedValue = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);

    if (!pastedValue) {
      return;
    }

    const nextDigits = Array(OTP_LENGTH).fill("");

    pastedValue.split("").forEach((digit, index) => {
      nextDigits[index] = digit;
    });

    updateDigits(nextDigits);
    inputRefs.current[Math.min(pastedValue.length, OTP_LENGTH) - 1]?.focus();
  }

  const token = digits.join("");
  const isFormBusy = verifyPending || resendPending;

  return (
    <div className="w-full border-base-300/50 shadow-lg">
      <div className="mb-6 space-y-1 text-center">
        <h1 className="text-2xl font-bold">Enter your verification code</h1>
        <p className="text-sm text-base-content/70">
          Use the 6-digit code we sent to your email to sign in or register.
        </p>
      </div>

      <form action={verifyAction} className="space-y-4">
        <div className="rounded-lg bg-base-200/50 px-4 py-3 text-center">
          <p className="text-xs uppercase tracking-[0.18em] text-base-content/50">Email</p>
          <p className="mt-1 text-sm font-medium text-base-content">{initialEmail}</p>
        </div>
        <input type="hidden" name="email" value={initialEmail} />

        <div className="space-y-2">
          <span className="text-sm font-medium text-base-content">6-digit code</span>
          <div className="flex justify-between gap-2">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={OTP_LENGTH}
                value={digit}
                disabled={isFormBusy}
                onChange={(event) => handleDigitChange(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onPaste={handlePaste}
                className="input input-lg h-14 flex-1 text-center text-xl font-semibold tracking-[0.2em]"
                aria-label={`Digit ${index + 1}`}
              />
            ))}
          </div>
          <input type="hidden" name="token" value={token} />
        </div>

        <button
          type="submit"
          disabled={verifyPending || token.length !== OTP_LENGTH}
          className="btn h-11 w-full font-semibold"
        >
          {verifyPending ? (
            <span className="badge flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying...
            </span>
          ) : (
            "Continue"
          )}
        </button>
      </form>

      <form action={resendAction} className="mt-4">
        <input type="hidden" name="email" value={initialEmail} />
        <button
          type="submit"
          disabled={resendPending || !initialEmail}
          className="btn btn-ghost h-11 w-full"
        >
          {resendPending ? (
            <span className="badge flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending new code...
            </span>
          ) : (
            <>
              <RotateCcw className="h-4 w-4" />
              Resend code
            </>
          )}
        </button>
      </form>
    </div>
  );
}
