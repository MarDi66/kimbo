"use client";

import { useState, useTransition } from "react";
import { updateHybridPage } from "@/app/(dashboard)/dashboard/videos/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PlusIcon, QuestionIcon, TrashIcon } from "@phosphor-icons/react";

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
        <label className="text-sm font-medium sr-only">FAQ</label>
        <p className="text-sm text-base-content/70">
          Add real questions viewers ask. Keep answers short and concrete.
        </p>
      </div>

      <div className="space-y-3">
        {faq.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-base-300 bg-base-100 p-3 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-base-content/70">
                <QuestionIcon className="h-4 w-4" />
                Question {index + 1}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeItem(index)}
                className="text-error"
                aria-label={`Remove question ${index + 1}`}
              >
                <TrashIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3 space-y-3">
              <div className="space-y-2">
                <label htmlFor={`faq-question-${index}`} className="text-sm font-medium">
                  Question
                </label>
                <input
                  id={`faq-question-${index}`}
                  placeholder="Ask a specific question..."
                  value={item.question}
                  onChange={(e) => updateItem(index, "question", e.target.value)}
                  className="input w-full"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={`faq-answer-${index}`} className="text-sm font-medium">
                  Answer
                </label>
                <textarea
                  id={`faq-answer-${index}`}
                  placeholder="Provide a concise answer."
                  value={item.answer}
                  onChange={(e) => updateItem(index, "answer", e.target.value)}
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
