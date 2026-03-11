"use client";

import { useState, useTransition } from "react";
import { updateHybridPageConstraints } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PlusIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";

interface ConstraintsEditorProps {
  videoId: string;
  initialConstraints: string[];
}

export function ConstraintsEditor({
  videoId,
  initialConstraints,
}: ConstraintsEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [constraints, setConstraints] = useState<string[]>(
    initialConstraints.length > 0 ? initialConstraints : [""],
  );

  const addConstraint = () => {
    setConstraints([...constraints, ""]);
  };

  const removeConstraint = (index: number) => {
    if (constraints.length === 1) {
      setConstraints([""]);
    } else {
      setConstraints(constraints.filter((_, i) => i !== index));
    }
  };

  const updateConstraint = (index: number, value: string) => {
    const newConstraints = [...constraints];
    newConstraints[index] = value;
    setConstraints(newConstraints);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPageConstraints(videoId, constraints);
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
        <label className="text-sm font-medium sr-only">Important Notes & Caveats</label>
        <p className="text-sm text-base-content/70">
          Add any limitations, prerequisites, or warnings viewers should know
          about. These help set proper expectations.
        </p>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {constraints.map((constraint, index) => (
          <div key={index} className="flex items-start gap-2 sm:items-center">
            <div className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning sm:mt-0">
              <WarningIcon className="h-3.5 w-3.5" />
            </div>
            <input
              placeholder={`Note ${index + 1}: e.g., "Requires Node.js 18 or higher"`}
              value={constraint}
              onChange={(e) => updateConstraint(index, e.target.value)}
              className="input flex-1 text-sm sm:text-base"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removeConstraint(index)}
              className="shrink-0 text-error sm:h-9 sm:w-9"
              aria-label={`Remove note ${index + 1}`}
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={addConstraint}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Note
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Notes"}
        </Button>
      </div>
    </form>
  );
}
