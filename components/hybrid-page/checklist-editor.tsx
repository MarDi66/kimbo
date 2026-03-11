"use client";

import { useState, useTransition } from "react";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckSquareIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

interface ChecklistEditorProps {
  videoId: string;
  initialChecklist: string[];
}

export function ChecklistEditor({
  videoId,
  initialChecklist,
}: ChecklistEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [checklist, setChecklist] = useState<string[]>(
    initialChecklist.length > 0 ? initialChecklist : [""],
  );

  const addItem = () => {
    setChecklist([...checklist, ""]);
  };

  const removeItem = (index: number) => {
    if (checklist.length === 1) {
      setChecklist([""]);
    } else {
      setChecklist(checklist.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, value: string) => {
    const next = [...checklist];
    next[index] = value;
    setChecklist(next);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPage(videoId, {
        final_checklist: checklist,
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
        <label className="text-sm font-medium sr-only">Final Checklist</label>
        <p className="text-sm text-base-content/70">
          Provide a concise checklist viewers can follow at the end.
        </p>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {checklist.map((item, index) => (
          <div key={index} className="flex items-start gap-2 sm:items-center">
            <div className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 sm:mt-0">
              <CheckSquareIcon className="h-3.5 w-3.5" />
            </div>
            <input
              placeholder={`Checklist item ${index + 1}...`}
              value={item}
              onChange={(e) => updateItem(index, e.target.value)}
              className="input flex-1 text-sm sm:text-base"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => removeItem(index)}
              className="shrink-0 text-error sm:h-9 sm:w-9"
              aria-label={`Remove checklist item ${index + 1}`}
            >
              <TrashIcon className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={addItem}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Checklist Item
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Checklist"}
        </Button>
      </div>
    </form>
  );
}
