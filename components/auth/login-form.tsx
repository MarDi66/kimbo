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
      <h1 className="text-2xl font-bold text-center mb-6">Welcome back</h1>
      <div>
        <form action={formAction} className="space-y-4">
          <label className="floating-label">
            <span>Your Email</span>
            <input id="email"
              name="email"
              type="email" 
              placeholder="you@example.com"
              required
              disabled={isPending}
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
