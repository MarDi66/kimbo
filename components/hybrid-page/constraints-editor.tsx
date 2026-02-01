"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateHybridPageConstraints } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";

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
        <Label className="sr-only">Important Notes & Caveats</Label>
        <p className="text-sm text-muted-foreground">
          Add any limitations, prerequisites, or warnings viewers should know
          about. These help set proper expectations.
        </p>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {constraints.map((constraint, index) => (
          <div key={index} className="flex items-start gap-2 sm:items-center">
            <div className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 sm:mt-0">
              <AlertTriangle className="h-3.5 w-3.5" />
            </div>
            <Input
              placeholder={`Note ${index + 1}: e.g., "Requires Node.js 18 or higher"`}
              value={constraint}
              onChange={(e) => updateConstraint(index, e.target.value)}
              className="flex-1 text-sm sm:text-base"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeConstraint(index)}
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={addConstraint}
        className="w-full text-sm sm:text-base"
      >
        <Plus className="mr-2 h-4 w-4" />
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
