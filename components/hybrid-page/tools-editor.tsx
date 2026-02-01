"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateHybridPageTools } from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";
import { Plus, Toolbox, Trash2 } from "lucide-react";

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
        <Label className="sr-only">Tools & Resources</Label>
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
              <Toolbox className="h-4 w-4" />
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
              <Trash2 className="h-4 w-4" />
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
        <Plus className="mr-2 h-4 w-4" />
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
