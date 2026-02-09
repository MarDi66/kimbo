"use client";

import { useActionState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { loginWithOtp, type AuthState } from "@/app/(auth)/actions";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<AuthState | null, FormData>(
    loginWithOtp,
    null
  );

  useEffect(() => {
    if (state?.error) {
      toast.error(state.error);
    }
    if (state?.success) {
      toast.success(state.message || "Check your email for the magic link!");
      router.push("/verify");
    }
  }, [state, router]);

  return (
    <div className="w-full max-w-sm border-base-300/50 shadow-lg">
      <div className="space-y-1 text-center">
        <div className="text-2xl font-bold">Welcome back</div>
        <div>
          Enter your email to sign in to your account
        </div>
      </div>
      <div>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              disabled={isPending}
              className="input h-11"
            />
          </div>
          <button
            type="submit"
            className="btn w-full h-11 font-semibold"
            disabled={isPending}
          >
            {isPending ? (
              <span className="badge flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending magic link...
              </span>
            ) : (
              "Send Magic Link"
            )}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-base-content/70">
          We&apos;ll send you a one-time login link to your email.
        </p>
      </div>
    </div>
  );
}
