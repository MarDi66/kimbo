"use client";

import { useState, useTransition } from "react";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";

interface AtAGlanceEditorProps {
  videoId: string;
  initialData: {
    summary: string | null;
    who_its_for: string | null;
    time_required_minutes: number | null;
    key_outcomes: string[];
  };
}

export function AtAGlanceEditor({
  videoId,
  initialData,
}: AtAGlanceEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState(initialData.summary || "");
  const [whoItsFor, setWhoItsFor] = useState(initialData.who_its_for || "");
  const [timeRequired, setTimeRequired] = useState(
    initialData.time_required_minutes
      ? String(initialData.time_required_minutes)
      : "",
  );
  const [outcomes, setOutcomes] = useState<string[]>(
    initialData.key_outcomes.length > 0 ? initialData.key_outcomes : [""],
  );

  const addOutcome = () => {
    setOutcomes([...outcomes, ""]);
  };

  const removeOutcome = (index: number) => {
    if (outcomes.length === 1) {
      setOutcomes([""]);
    } else {
      setOutcomes(outcomes.filter((_, i) => i !== index));
    }
  };

  const updateOutcome = (index: number, value: string) => {
    const newOutcomes = [...outcomes];
    newOutcomes[index] = value;
    setOutcomes(newOutcomes);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedMinutes = timeRequired.trim()
      ? Number.parseInt(timeRequired, 10)
      : null;

    if (parsedMinutes !== null && Number.isNaN(parsedMinutes)) {
      toast.error("Time required must be a number of minutes.");
      return;
    }

    startTransition(async () => {
      const result = await updateHybridPage(videoId, {
        summary,
        who_its_for: whoItsFor,
        time_required_minutes: parsedMinutes,
        key_outcomes: outcomes,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
      <div className="space-y-2">
        <label htmlFor="summary" className="text-sm font-medium">Summary</label>
        <textarea
          id="summary"
          placeholder="2-4 sentences that clearly explain what this video covers."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={4}
          className="resize-none text-sm sm:text-base"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="who_its_for" className="text-sm font-medium">Who it&apos;s for</label>
          <input
            id="who_its_for"
            placeholder="Beginner, Intermediate, Advanced, or a role"
            value={whoItsFor}
            onChange={(e) => setWhoItsFor(e.target.value)}
            className="text-sm sm:text-base"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="time_required_minutes" className="text-sm font-medium">Time required (minutes)</label>
          <input
            id="time_required_minutes"
            type="number"
            min={1}
            max={600}
            placeholder="e.g., 15"
            value={timeRequired}
            onChange={(e) => setTimeRequired(e.target.value)}
            className="text-sm sm:text-base"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Key outcomes</label>
        <p className="text-sm text-base-content/70">
          List the concrete results viewers will achieve after watching.
        </p>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {outcomes.map((outcome, index) => (
          <div key={index} className="flex items-start gap-2 sm:items-center">
            <div className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary sm:mt-0">
              {index + 1}
            </div>
            <input
              placeholder={`Outcome ${index + 1}...`}
              value={outcome}
              onChange={(e) => updateOutcome(index, e.target.value)}
              className="flex-1 text-sm sm:text-base"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removeOutcome(index)}
              className="shrink-0 text-error sm:h-9 sm:w-9"
              aria-label={`Remove outcome ${index + 1}`}
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={addOutcome}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Outcome
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Overview"}
        </Button>
      </div>
    </form>
  );
}
