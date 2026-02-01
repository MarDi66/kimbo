"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { isPostHogEnabled } from "@/lib/analytics/posthog-browser";

type PostHogIdentifyProps = {
  userId: string;
  username?: string | null;
  displayName?: string | null;
};

export function PostHogIdentify({
  userId,
  username,
  displayName,
}: PostHogIdentifyProps) {
  useEffect(() => {
    if (!isPostHogEnabled()) return;
    if (!userId) return;

    posthog.identify(userId, {
      username: username ?? undefined,
      display_name: displayName ?? undefined,
    });
  }, [userId, username, displayName]);

  return null;
}
