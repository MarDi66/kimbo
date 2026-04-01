"use client";

import { useState } from "react";
import { SparkleIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  TONES,
  TONE_LABELS,
  TONE_DESCRIPTIONS,
  type Tone,
} from "@/lib/tones";
import {
  aiHybridUpdateResponseSchema,
  type HybridSection,
} from "@/types/hybrid-sections";

interface ToneSelectorProps {
  videoId: string;
  currentTone: Tone;
  currentSections: HybridSection[];
  isAiAvailable: boolean;
  onSectionsUpdated: (sections: HybridSection[], tone: Tone) => void;
}

export function ToneSelector({
  videoId,
  currentTone,
  currentSections,
  isAiAvailable,
  onSectionsUpdated,
}: ToneSelectorProps) {
  const [selectedTone, setSelectedTone] = useState<Tone | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isSameTone = selectedTone === currentTone;

  const handleToneClick = (tone: Tone) => {
    if (isLoading) return;
    setSelectedTone(tone);
  };

  const handleConfirm = async () => {
    if (!selectedTone) return;

    setIsLoading(true);

    try {
      const response = await fetch("/api/hybrid-pages/ai-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId,
          userPrompt: `Regenerate all sections using a ${TONE_LABELS[selectedTone].toLowerCase()} tone. Rewrite every section to match this tone while preserving all factual content.`,
          currentSections,
          tone: selectedTone,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMessage =
          payload && typeof payload?.error === "string"
            ? payload.error
            : "Failed to regenerate sections";
        toast.error(errorMessage);
        return;
      }

      const parsed = aiHybridUpdateResponseSchema.safeParse(payload);
      if (!parsed.success) {
        toast.error("Received an invalid response from the AI.");
        return;
      }

      onSectionsUpdated(parsed.data.updatedSections, selectedTone);
      toast.success(
        isSameTone
          ? "Sections regenerated successfully."
          : `Tone changed to ${TONE_LABELS[selectedTone]}. Review & save when ready.`,
      );
    } catch {
      toast.error("Unable to reach AI service. Please try again.");
    } finally {
      setIsLoading(false);
      setSelectedTone(null);
    }
  };

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-base-content">Tone</h3>
          {!isAiAvailable && (
            <span className="text-xs text-muted-foreground">(AI credits required)</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {TONES.map((tone) => {
            const isActive = tone === currentTone;
            return (
              <button
                key={tone}
                type="button"
                disabled={!isAiAvailable || isLoading}
                onClick={() => handleToneClick(tone)}
                title={TONE_DESCRIPTIONS[tone]}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  isActive
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-transparent text-base-content/70 hover:border-primary/40 hover:bg-primary/5"
                }`}
              >
                {TONE_LABELS[tone]}
                {isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedTone !== null && !isLoading && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setSelectedTone(null);
          }}
        >
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isSameTone
                  ? `Regenerate with ${TONE_LABELS[selectedTone]} tone?`
                  : `Switch to ${TONE_LABELS[selectedTone]} tone?`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isSameTone
                  ? `This will regenerate all sections using the current ${TONE_LABELS[selectedTone].toLowerCase()} tone. Your existing content will be replaced.`
                  : `This will regenerate all sections using a ${TONE_LABELS[selectedTone].toLowerCase()} tone instead of ${TONE_LABELS[currentTone].toLowerCase()}. Your existing content will be replaced.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirm}>
                <SparkleIcon className="h-4 w-4" />
                {isSameTone ? "Regenerate" : "Switch & Regenerate"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {isLoading && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-base-content/70">
          <SpinnerGapIcon className="h-4 w-4 animate-spin text-primary" />
          Regenerating sections with {TONE_LABELS[selectedTone ?? currentTone].toLowerCase()} tone...
        </div>
      )}
    </>
  );
}
