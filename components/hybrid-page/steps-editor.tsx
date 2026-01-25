"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateHybridPageSteps } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";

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
        <Label>Step-by-Step Guide</Label>
        <p className="text-sm text-muted-foreground">
          Break down the video content into actionable steps. This creates a
          HowTo schema that AI bots love to cite.
        </p>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {steps.map((step, index) => (
          <div
            key={index}
            className="relative rounded-lg border border-border bg-card p-3 sm:p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground sm:h-7 sm:w-7 sm:text-sm">
                  {index + 1}
                </span>
                <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                  Step {index + 1}
                </span>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => moveStep(index, "up")}
                  disabled={index === 0}
                  className="h-7 w-7 text-muted-foreground sm:h-8 sm:w-8"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 15l7-7 7 7"
                    />
                  </svg>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => moveStep(index, "down")}
                  disabled={index === steps.length - 1}
                  className="h-7 w-7 text-muted-foreground sm:h-8 sm:w-8"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeStep(index)}
                  className="h-7 w-7 text-muted-foreground hover:text-destructive sm:h-8 sm:w-8"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor={`step-title-${index}`}>Title</Label>
                <Input
                  id={`step-title-${index}`}
                  placeholder="e.g., Install the required dependencies"
                  value={step.title}
                  onChange={(e) => updateStep(index, "title", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`step-description-${index}`}>Description</Label>
                <Textarea
                  id={`step-description-${index}`}
                  placeholder="Explain what to do in this step..."
                  value={step.description}
                  onChange={(e) =>
                    updateStep(index, "description", e.target.value)
                  }
                  rows={3}
                  className="resize-none"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={addStep}
        className="w-full text-sm sm:text-base"
      >
        <svg
          className="mr-2 h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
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
