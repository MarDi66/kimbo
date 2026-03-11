"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { SpinnerGapIcon, SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  aiHybridUpdateResponseSchema,
  type HybridSection,
} from "@/types/hybrid-sections";

interface AIUpdateEditorProps {
  videoId: string;
  initialSections: HybridSection[];
  isAiAvailable?: boolean;
  upgradeUrl?: string;
  quotaMessage?: string | null;
}

export function AIUpdateEditor({
  videoId,
  initialSections,
  isAiAvailable = true,
  upgradeUrl = "/dashboard/billing",
  quotaMessage,
}: AIUpdateEditorProps) {
  const [userPrompt, setUserPrompt] = useState("");
  const [sections, setSections] = useState<HybridSection[]>(initialSections);
  const [changesSummary, setChangesSummary] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [upgradeActionUrl, setUpgradeActionUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const disableSend = useMemo(
    () => isLoading || !isAiAvailable || userPrompt.trim().length < 4,
    [isLoading, isAiAvailable, userPrompt],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedPrompt = userPrompt.trim();

    if (trimmedPrompt.length < 4) {
      setErrorMessage("Please provide more detail about the update you want.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setUpgradeActionUrl(null);

    try {
      const response = await fetch("/api/hybrid-pages/ai-update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoId,
          userPrompt: trimmedPrompt,
          currentSections: sections,
        }),
      });

      const payload = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        const errorCode =
          payload && typeof payload?.code === "string"
            ? payload.code
            : null;
        const serverUpgradeUrl =
          payload && typeof payload?.upgradeUrl === "string"
            ? payload.upgradeUrl
            : null;

        if (errorCode === "quota_exceeded") {
          setErrorMessage(
            "You have reached your monthly AI quota. Upgrade your plan to continue using AI edits.",
          );
          setUpgradeActionUrl(serverUpgradeUrl || upgradeUrl);
          return;
        }

        if (errorCode === "rate_limited") {
          setErrorMessage("Too many AI requests. Please try again in a minute.");
          return;
        }

        const serverError =
          payload && typeof payload?.error === "string"
            ? payload.error
            : "Failed to update hybrid page with AI";
        setErrorMessage(serverError);
        return;
      }

      const parsedPayload = aiHybridUpdateResponseSchema.safeParse(payload);

      if (!parsedPayload.success) {
        setErrorMessage("Received an invalid response from the AI endpoint.");
        return;
      }

      setSections(parsedPayload.data.updatedSections);
      setChangesSummary(parsedPayload.data.summary);
      setUserPrompt("");
    } catch (error) {
      console.error("Failed to submit AI update prompt:", error);
      setErrorMessage("Unable to reach AI update service. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="space-y-4 sm:space-y-6">
      <div className="rounded-lg border border-base-300 bg-base-100 p-4 sm:p-6">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-base-content sm:text-lg">
            AI Update
          </h2>
          <p className="text-sm text-base-content/70">
            Describe the edits you want for this hybrid page. AI will update and
            save the sections for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label htmlFor="ai-update-prompt" className="sr-only">
            Describe updates for this hybrid page
          </label>
          <textarea
            id="ai-update-prompt"
            value={userPrompt}
            onChange={(event) => setUserPrompt(event.target.value)}
            placeholder="Example: Rewrite the summary for beginners, add a concise tools section, and shorten the FAQ."
            disabled={isLoading}
            rows={6}
            className="textarea w-full resize-y text-sm sm:text-base"
          />

          {errorMessage && (
            <div className="rounded-md border border-error/30 bg-error/10 px-3 py-2 text-sm text-error">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={disableSend}
            >
              {isLoading ? (
                <>
                  <SpinnerGapIcon className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <SparkleIcon className="h-4 w-4" />
                  Send to AI
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      {changesSummary && (
        <div className="rounded-lg border border-base-300 bg-base-100 p-4 sm:p-6">
          <h3 className="text-sm font-semibold text-base-content sm:text-base">
            Changes Applied
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-base-content/80">
            {changesSummary}
          </p>
        </div>
      )}

      <div className="rounded-lg border border-base-300 bg-base-100 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-base-content sm:text-base">
            Current Hybrid Sections
          </h3>
          <span className="text-xs text-base-content/60">
            {sections.length} section{sections.length === 1 ? "" : "s"}
          </span>
        </div>

        {isLoading && (
          <div className="mt-4 space-y-2">
            <div className="skeleton h-5 w-1/3" />
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-5 w-1/4" />
            <div className="skeleton h-16 w-full" />
          </div>
        )}

        {!isLoading && sections.length === 0 && (
          <p className="mt-3 text-sm text-base-content/70">
            No sections yet. Ask AI to generate the first draft.
          </p>
        )}

        {!isLoading && sections.length > 0 && (
          <div className="mt-4 space-y-3">
            {sections.map((section) => (
              <article
                key={section.id}
                className="rounded-md border border-base-300 bg-base-100 p-3 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-base-content sm:text-base">
                    {section.title}
                  </h4>
                  <span className="rounded-full bg-base-200 px-2 py-0.5 text-xs text-base-content/70">
                    {section.type}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-base-content/80 sm:text-base">
                  {section.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>

      {!isAiAvailable && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <p>
            {quotaMessage ||
              "AI updates are unavailable because your monthly credits are exhausted."}
          </p>
          <Link href={upgradeUrl} className="link mt-2 inline-flex text-sm">
            Upgrade to Pro
          </Link>
        </div>
      )}

      {upgradeActionUrl && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <p>Need more AI credits to continue editing with AI.</p>
          <Link href={upgradeActionUrl} className="link mt-2 inline-flex text-sm">
            Upgrade to Pro
          </Link>
        </div>
      )}
    </section>
  );
}
