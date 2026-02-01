"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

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
        <Label className="sr-only">Troubleshooting</Label>
        <p className="text-sm text-muted-foreground">
          Capture common issues and their fixes so AI answers can quote them
          directly.
        </p>
      </div>

      <div className="space-y-3">
        {items.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-border bg-card p-3 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Issue {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeItem(index)}
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3 space-y-3">
              <div className="space-y-2">
                <Label htmlFor={`problem-${index}`}>Problem</Label>
                <Input
                  id={`problem-${index}`}
                  placeholder="What goes wrong?"
                  value={item.problem}
                  onChange={(e) =>
                    updateItem(index, "problem", e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`fix-${index}`}>Fix</Label>
                <Textarea
                  id={`fix-${index}`}
                  placeholder="How do you fix it?"
                  value={item.fix}
                  onChange={(e) => updateItem(index, "fix", e.target.value)}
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
        onClick={addItem}
        className="w-full text-sm sm:text-base"
      >
        <Plus className="mr-2 h-4 w-4" />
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
