"use client";

import { useState, useTransition } from "react";
import { updateHybridPageSteps } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CaretDownIcon, CaretUpIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

interface Step {
  title: string;
  description: string;
}

interface StepsEditorProps {
  videoId: string;
  initialSteps: Step[];
}

export function StepsEditor({ videoId, initialSteps }: StepsEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [steps, setSteps] = useState<Step[]>(
    initialSteps.length > 0 ? initialSteps : [{ title: "", description: "" }],
  );

  const addStep = () => {
    setSteps([...steps, { title: "", description: "" }]);
  };

  const removeStep = (index: number) => {
    if (steps.length === 1) {
      setSteps([{ title: "", description: "" }]);
    } else {
      setSteps(steps.filter((_, i) => i !== index));
    }
  };

  const updateStep = (index: number, field: keyof Step, value: string) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setSteps(newSteps);
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= steps.length) return;

    const newSteps = [...steps];
    [newSteps[index], newSteps[newIndex]] = [
      newSteps[newIndex],
      newSteps[index],
    ];
    setSteps(newSteps);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPageSteps(videoId, steps);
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
        <label className="text-sm font-medium sr-only">Step-by-Step Guide</label>
        <p className="text-sm text-base-content/70">
          Break down the video content into actionable steps. This creates a
          HowTo schema that AI bots love to cite.
        </p>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {steps.map((step, index) => (
          <div
            key={index}
            className="relative rounded-lg border border-base-300 bg-base-100 p-3 sm:p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="badge flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content sm:h-7 sm:w-7 sm:text-sm">
                  {index + 1}
                </span>
                <span className="badge text-xs font-medium text-base-content/70 sm:text-sm">
                  Step {index + 1}
                </span>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => moveStep(index, "up")}
                  disabled={index === 0}
                  className="text-base-content/70 sm:h-8 sm:w-8"
                  aria-label={`Move step ${index + 1} up`}
                >
                  <CaretUpIcon className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => moveStep(index, "down")}
                  disabled={index === steps.length - 1}
                  className="text-base-content/70 sm:h-8 sm:w-8"
                  aria-label={`Move step ${index + 1} down`}
                >
                  <CaretDownIcon className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => removeStep(index)}
                  className="text-error sm:h-8 sm:w-8"
                  aria-label={`Remove step ${index + 1}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <label htmlFor={`step-title-${index}`} className="text-sm font-medium">
                  Title
                </label>
                <input
                  id={`step-title-${index}`}
                  placeholder="e.g., Install the required dependencies"
                  value={step.title}
                  onChange={(e) => updateStep(index, "title", e.target.value)}
                  className="input w-full"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor={`step-description-${index}`} className="text-sm font-medium">
                  Description
                </label>
                <textarea
                  id={`step-description-${index}`}
                  placeholder="Explain what to do in this step..."
                  value={step.description}
                  onChange={(e) => updateStep(index, "description", e.target.value)}
                  rows={3}
                  className="textarea resize-none"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={addStep}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Step
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Steps"}
        </Button>
      </div>
    </form>
  );
}
