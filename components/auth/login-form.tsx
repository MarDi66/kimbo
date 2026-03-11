"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { requestEmailOtp, type AuthState } from "@/app/(auth)/actions";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type LoginFormProps = {
  initialEmail?: string;
};

export function LoginForm({ initialEmail = "" }: LoginFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<AuthState | null, FormData>(
    requestEmailOtp,
    null
  );

  useEffect(() => {
    if (state?.error) {
      toast.error(state.error);
    }
    if (state?.success && state.email) {
      toast.success(state.message || "We sent a 6-digit code to your email.");
      router.push(`/verify?email=${encodeURIComponent(state.email)}`);
    }
  }, [state, router]);

  return (
    <div className="w-full max-w-sm border-base-300/50 shadow-lg">
      <h1 className="mb-2 text-center text-2xl font-bold">Sign in or create your account</h1>
      <p className="mb-6 text-center text-sm text-base-content/70">
        Enter your email and we&apos;ll send you a 6-digit verification code.
      </p>
      <div>
        <form action={formAction} className="space-y-4">
          <label className="floating-label">
            <span>Your Email</span>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              disabled={isPending}
              autoComplete="email"
              defaultValue={initialEmail}
              className="input input-md w-full"
            />
          </label>
          <button
            type="submit"
            className="btn w-full h-11 font-semibold"
            disabled={isPending}
          >
            {isPending ? (
              <span className="badge flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending code...
              </span>
            ) : (
              "Send 6-digit code"
            )}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-base-content/70">
          The same OTP flow works for both login and registration.
        </p>
      </div>
    </div>
  );
}
