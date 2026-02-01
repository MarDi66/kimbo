"use client";

import { useEffect, useRef } from "react";
import posthog from "posthog-js";
import { isPostHogEnabled } from "@/lib/analytics/posthog-browser";

type PublicPageAnalyticsProps = {
  ownerUserId: string;
  videoId: string;
  videoSlug: string;
  videoProvider: string;
  enabled?: boolean;
};

export function PublicPageAnalytics({
  ownerUserId,
  videoId,
  videoSlug,
  videoProvider,
  enabled = true,
}: PublicPageAnalyticsProps) {
  const hasCaptured = useRef(false);

  useEffect(() => {
    if (!enabled || !isPostHogEnabled()) return;
    if (hasCaptured.current) return;

    posthog.capture("public_hybrid_page_viewed", {
      owner_user_id: ownerUserId,
      video_id: videoId,
      video_slug: videoSlug,
      video_provider: videoProvider,
      page_type: "public",
      referrer: document.referrer || undefined,
    });

    hasCaptured.current = true;
  }, [enabled, ownerUserId, videoId, videoSlug, videoProvider]);

  return null;
}
