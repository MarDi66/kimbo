"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateHybridPageTakeaways } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";

interface TakeawaysEditorProps {
  videoId: string;
  initialTakeaways: string[];
}

export function TakeawaysEditor({
  videoId,
  initialTakeaways,
}: TakeawaysEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [takeaways, setTakeaways] = useState<string[]>(
    initialTakeaways.length > 0 ? initialTakeaways : [""],
  );

  const addTakeaway = () => {
    setTakeaways([...takeaways, ""]);
  };

  const removeTakeaway = (index: number) => {
    if (takeaways.length === 1) {
      setTakeaways([""]);
    } else {
      setTakeaways(takeaways.filter((_, i) => i !== index));
    }
  };

  const updateTakeaway = (index: number, value: string) => {
    const newTakeaways = [...takeaways];
    newTakeaways[index] = value;
    setTakeaways(newTakeaways);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPageTakeaways(videoId, takeaways);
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
        <Label>Key Takeaways</Label>
        <p className="text-sm text-muted-foreground">
          List the main points viewers will learn from this video. These appear
          as bullet points on your hybrid page.
        </p>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {takeaways.map((takeaway, index) => (
          <div key={index} className="flex items-start gap-2 sm:items-center">
            <div className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary sm:mt-0">
              {index + 1}
            </div>
            <Input
              placeholder={`Takeaway ${index + 1}...`}
              value={takeaway}
              onChange={(e) => updateTakeaway(index, e.target.value)}
              className="flex-1 text-sm sm:text-base"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeTakeaway(index)}
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive sm:h-9 sm:w-9"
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
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={addTakeaway}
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
        Add Takeaway
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Takeaways"}
        </Button>
      </div>
    </form>
  );
}
