"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateHybridPageTools } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";

interface Tool {
  name: string;
  url?: string;
}

interface ToolsEditorProps {
  videoId: string;
  initialTools: Tool[];
}

export function ToolsEditor({ videoId, initialTools }: ToolsEditorProps) {
  const [isPending, startTransition] = useTransition();
  const [tools, setTools] = useState<Tool[]>(
    initialTools.length > 0 ? initialTools : [{ name: "", url: "" }],
  );

  const addTool = () => {
    setTools([...tools, { name: "", url: "" }]);
  };

  const removeTool = (index: number) => {
    if (tools.length === 1) {
      setTools([{ name: "", url: "" }]);
    } else {
      setTools(tools.filter((_, i) => i !== index));
    }
  };

  const updateTool = (index: number, field: keyof Tool, value: string) => {
    const newTools = [...tools];
    newTools[index] = { ...newTools[index], [field]: value };
    setTools(newTools);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    startTransition(async () => {
      const result = await updateHybridPageTools(videoId, tools);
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
        <Label>Tools & Resources</Label>
        <p className="text-sm text-muted-foreground">
          List any tools, software, or resources mentioned in the video. Adding
          URLs helps both users and AI bots find them.
        </p>
      </div>

      <div className="space-y-3">
        {tools.map((tool, index) => (
          <div
            key={index}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-start sm:gap-2"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary sm:mt-0.5">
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
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <div className="flex-1 space-y-2 min-w-0">
              <Input
                placeholder="Tool name (e.g., VS Code, Figma)"
                value={tool.name}
                onChange={(e) => updateTool(index, "name", e.target.value)}
                className="text-sm sm:text-base"
              />
              <Input
                placeholder="URL (optional)"
                type="url"
                value={tool.url || ""}
                onChange={(e) => updateTool(index, "url", e.target.value)}
                className="text-sm sm:text-base"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => removeTool(index)}
              className="h-9 w-9 shrink-0 self-start text-muted-foreground hover:text-destructive sm:self-auto"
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
        onClick={addTool}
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
        Add Tool
      </Button>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
          {isPending ? "Saving..." : "Save Tools"}
        </Button>
      </div>
    </form>
  );
}
