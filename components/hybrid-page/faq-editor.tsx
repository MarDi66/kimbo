"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";
import { HelpCircle, Plus, Trash2 } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqEditorProps {
  videoId: string;
  initialFaq: FaqItem[];
}

export function FaqEditor({ videoId, initialFaq }: FaqEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [faq, setFaq] = useState<FaqItem[]>(
    initialFaq.length > 0 ? initialFaq : [{ question: "", answer: "" }],
  );

  const addItem = () => {
    setFaq([...faq, { question: "", answer: "" }]);
  };

  const removeItem = (index: number) => {
    if (faq.length === 1) {
      setFaq([{ question: "", answer: "" }]);
    } else {
      setFaq(faq.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof FaqItem, value: string) => {
    const next = [...faq];
    next[index] = { ...next[index], [field]: value };
    setFaq(next);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPage(videoId, { faq });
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
        <Label className="sr-only">FAQ</Label>
        <p className="text-sm text-muted-foreground">
          Add real questions viewers ask. Keep answers short and concrete.
        </p>
      </div>

      <div className="space-y-3">
        {faq.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-border bg-card p-3 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <HelpCircle className="h-4 w-4" />
                Question {index + 1}
              </div>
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
                <Label htmlFor={`faq-question-${index}`}>Question</Label>
                <Input
                  id={`faq-question-${index}`}
                  placeholder="Ask a specific question..."
                  value={item.question}
                  onChange={(e) =>
                    updateItem(index, "question", e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`faq-answer-${index}`}>Answer</Label>
                <Textarea
                  id={`faq-answer-${index}`}
                  placeholder="Provide a concise answer."
                  value={item.answer}
                  onChange={(e) =>
                    updateItem(index, "answer", e.target.value)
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
        onClick={addItem}
        className="w-full text-sm sm:text-base"
      >
        <Plus className="mr-2 h-4 w-4" />
        Add Question
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save FAQ"}
        </Button>
      </div>
    </form>
  );
}
