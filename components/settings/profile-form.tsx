"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { Check, Loader2, X } from "lucide-react";
import {
  updateProfile,
  checkUsernameAvailability,
  type SettingsState,
} from "@/app/(dashboard)/dashboard/settings/actions";
import type { Profile } from "@/types/database";

interface ProfileFormProps {
  profile: Profile;
}

type UsernameValidation = {
  checking: boolean;
  available: boolean | null;
  error?: string;
};

function validateUsernameFormat(username: string): {
  valid: boolean;
  error?: string;
} {
  if (username.length < 3) {
    return { valid: false, error: "Username must be at least 3 characters" };
  }

  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(username)) {
    return {
      valid: false,
      error: "Only letters, numbers, hyphens, and underscores allowed",
    };
  }

  return { valid: true };
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState<
    SettingsState | null,
    FormData
  >(updateProfile, null);

  const [username, setUsername] = useState(profile.username);
  const [usernameValidation, setUsernameValidation] =
    useState<UsernameValidation>({
      checking: false,
      available: null,
    });
  const [bioLength, setBioLength] = useState(profile.bio?.length || 0);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Check username availability with debounce
  const checkUsername = useCallback(
    async (usernameToCheck: string) => {
      // If same as current, no need to check
      if (usernameToCheck === profile.username) {
        setUsernameValidation({ checking: false, available: null });
        return;
      }

      // Validate format first
      const formatCheck = validateUsernameFormat(usernameToCheck);
      if (!formatCheck.valid) {
        setUsernameValidation({
          checking: false,
          available: false,
          error: formatCheck.error,
        });
        return;
      }

      // Check availability on server
      setUsernameValidation({ checking: true, available: null });
      const result = await checkUsernameAvailability(usernameToCheck);
      setUsernameValidation({
        checking: false,
        available: result.available,
        error: result.error,
      });
    },
    [profile.username],
  );

  // Debounced username change handler
  const handleUsernameChange = useCallback(
    (newUsername: string) => {
      const lowercaseUsername = newUsername.toLowerCase();
      setUsername(lowercaseUsername);

      // Clear any pending debounce
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      // If same as original, reset immediately
      if (lowercaseUsername === profile.username) {
        setUsernameValidation({ checking: false, available: null });
        return;
      }

      // Validate format immediately for quick feedback
      const formatCheck = validateUsernameFormat(lowercaseUsername);
      if (!formatCheck.valid) {
        setUsernameValidation({
          checking: false,
          available: false,
          error: formatCheck.error,
        });
        return;
      }

      // Show checking state and debounce the server call
      setUsernameValidation({ checking: true, available: null });
      debounceRef.current = setTimeout(() => {
        checkUsername(lowercaseUsername);
      }, 500);
    },
    [profile.username, checkUsername],
  );

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Show toast on state change
  useEffect(() => {
    if (state?.success) {
      toast.success(state.message || "Profile updated!");
    } else if (state?.error) {
      toast.error(state.error);
    }
  }, [state]);

  const isUsernameValid =
    username === profile.username ||
    (usernameValidation.available === true && !usernameValidation.checking);

  const showUsernameError =
    usernameValidation.available === false && username !== profile.username;

  return (
    <div className="border-border/50">
      <div>
        <div className="text-lg sm:text-xl">
          Profile Information
        </div>
        <div className="text-sm">
          Update your public profile information
        </div>
      </div>
      <div>
        <form action={formAction} className="space-y-4 sm:space-y-6">
          {/* Username */}
          <div className="space-y-2">
            <label htmlFor="username" className="label-text">
              Username
            </label>
            <div className="relative">
              <input
                id="username"
                name="username"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="your-username"
                className={`input w-full pr-10 ${
                  showUsernameError
                    ? "border-destructive focus-visible:ring-destructive"
                    : usernameValidation.available === true
                      ? "border-green-500 focus-visible:ring-green-500"
                      : ""
                }`}
                required
                minLength={3}
                maxLength={30}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameValidation.checking ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : usernameValidation.available === true ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : showUsernameError ? (
                  <X className="h-4 w-4 text-destructive" />
                ) : null}
              </div>
            </div>
            {usernameValidation.error && username !== profile.username && (
              <p className="text-xs text-destructive">
                {usernameValidation.error}
              </p>
            )}
            {usernameValidation.available && (
              <p className="text-xs text-green-600 dark:text-green-400">
                Username is available!
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Your unique identifier. Only lowercase letters, numbers, hyphens,
              and underscores.
            </p>
          </div>

          {/* Display Name */}
          <div className="space-y-2">
            <label htmlFor="display_name" className="label-text">
              Display Name
            </label>
            <input
              id="display_name"
              name="display_name"
              defaultValue={profile.display_name || ""}
              placeholder="Your Name"
              maxLength={100}
              className="input w-full"
            />
            <p className="text-xs text-muted-foreground">
              How your name appears publicly. This can include spaces and
              special characters.
            </p>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <label htmlFor="bio" className="label-text">
              Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              defaultValue={profile.bio || ""}
              placeholder="Tell us about yourself..."
              rows={4}
              maxLength={500}
              onChange={(e) => setBioLength(e.target.value.length)}
              className="textarea resize-none"
            />
            <div className="flex justify-between">
              <p className="text-xs text-muted-foreground">
                A short description about yourself.
              </p>
              <p
                className={`text-xs ${
                  bioLength > 450
                    ? "text-yellow-600 dark:text-yellow-400"
                    : "text-muted-foreground"
                } ${bioLength >= 500 ? "text-destructive" : ""}`}
              >
                {bioLength}/500
              </p>
            </div>
          </div>

          {/* Error Display */}
          {state?.error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {state.error}
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending || !isUsernameValid}
              className="btn w-full sm:w-auto"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
