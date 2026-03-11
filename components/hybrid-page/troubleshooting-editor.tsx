"use client";

import { useState, useTransition } from "react";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";

interface TroubleshootItem {
  problem: string;
  fix: string;
}

interface TroubleshootingEditorProps {
  videoId: string;
  initialItems: TroubleshootItem[];
}

export function TroubleshootingEditor({
  videoId,
  initialItems,
}: TroubleshootingEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [items, setItems] = useState<TroubleshootItem[]>(
    initialItems.length > 0 ? initialItems : [{ problem: "", fix: "" }],
  );

  const addItem = () => {
    setItems([...items, { problem: "", fix: "" }]);
  };

  const removeItem = (index: number) => {
    if (items.length === 1) {
      setItems([{ problem: "", fix: "" }]);
    } else {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (
    index: number,
    field: keyof TroubleshootItem,
    value: string,
  ) => {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    setItems(next);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPage(videoId, {
        troubleshooting: items,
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
        <label className="text-sm font-medium sr-only">Troubleshooting</label>
        <p className="text-sm text-base-content/70">
          Capture common issues and their fixes so AI answers can quote them
          directly.
        </p>
      </div>

      <div className="space-y-3">
        {items.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-base-300 bg-base-100 p-3 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <span className="badge text-xs font-medium text-base-content/70">
                Issue {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeItem(index)}
                className="text-error"
                aria-label={`Remove issue ${index + 1}`}
              >
                <TrashIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3 space-y-3">
              <div className="space-y-2">
                <label htmlFor={`problem-${index}`} className="text-sm font-medium">
                  Problem
                </label>
                <input
                  id={`problem-${index}`}
                  placeholder="What goes wrong?"
                  value={item.problem}
                  onChange={(e) => updateItem(index, "problem", e.target.value)}
                  className="input w-full"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={`fix-${index}`} className="text-sm font-medium">
                  Fix
                </label>
                <textarea
                  id={`fix-${index}`}
                  placeholder="How do you fix it?"
                  value={item.fix}
                  onChange={(e) => updateItem(index, "fix", e.target.value)}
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
        onClick={addItem}
        className="w-full text-sm sm:text-base"
      >
        <PlusIcon className="h-4 w-4" />
        Add Issue
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Troubleshooting"}
        </Button>
      </div>
    </form>
  );
}
