"use client";

import { useState, useTransition } from "react";
import { updateHybridPageTakeaways } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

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
        <label className="text-sm font-medium sr-only">Key Takeaways</label>
        <p className="text-sm text-base-content/70">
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
            <input
              placeholder={`Takeaway ${index + 1}...`}
              value={takeaway}
              onChange={(e) => updateTakeaway(index, e.target.value)}
              className="input flex-1 text-sm sm:text-base"
            />
            <button
              type="button"
              onClick={() => removeTakeaway(index)}
              className="btn btn-ghost h-8 w-8 shrink-0 text-base-content/70 hover:text-error sm:h-9 sm:w-9"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addTakeaway}
        className="btn w-full text-sm sm:text-base"
      >
        <Plus className="mr-2 h-4 w-4" />
        Add Takeaway
      </button>

      <div className="flex justify-end">
        <button type="submit" disabled={isPending} className="btn w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Takeaways"}
        </button>
      </div>
    </form>
  );
}
