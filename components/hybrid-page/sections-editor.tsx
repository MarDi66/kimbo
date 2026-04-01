"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  CaretDownIcon,
  CaretUpIcon,
  FloppyDiskIcon,
  PencilSimpleIcon,
  PlusIcon,
  SpinnerGapIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { updateHybridPageSections } from "@/app/(dashboard)/dashboard/videos/actions";
import type { HybridSection } from "@/types/hybrid-sections";
import { ToneSelector } from "./tone-selector";
import { DEFAULT_TONE, type Tone } from "@/lib/tones";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Field, FieldLabel, FieldSet } from "../ui/field";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SectionsEditorProps {
  videoId: string;
  initialSections: HybridSection[];
  initialTone?: Tone;
  isAiAvailable?: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateId() {
  return `section-${Date.now().toString(36)}`;
}

const SECTION_TYPES = [
  "summary",
  "notes",
  "steps",
  "tools",
  "faq",
  "checklist",
  "troubleshooting",
  "custom",
] as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SectionsEditor({
  videoId,
  initialSections,
  initialTone,
  isAiAvailable = true,
}: SectionsEditorProps) {
  const [sections, setSections] = useState<HybridSection[]>(initialSections);
  const [currentTone, setCurrentTone] = useState<Tone>(initialTone ?? DEFAULT_TONE);
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [isSaving, startSaveTransition] = useTransition();

  const hasUnsavedChanges = useMemo(() => {
    if (sections.length !== initialSections.length) return true;
    return JSON.stringify(sections) !== JSON.stringify(initialSections);
  }, [sections, initialSections]);

  // --- Section CRUD ---

  const updateSection = useCallback(
    (id: string, field: keyof HybridSection, value: string) => {
      setSections((prev) =>
        prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
      );
    },
    [],
  );

  const moveSection = useCallback((index: number, direction: -1 | 1) => {
    setSections((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const removeSection = useCallback(
    (id: string) => {
      setSections((prev) => prev.filter((s) => s.id !== id));
      setOpenItems((prev) => prev.filter((v) => v !== id));
    },
    [],
  );

  const addSection = useCallback(() => {
    const newSection: HybridSection = {
      id: generateId(),
      title: "New Section",
      type: "notes",
      content: "",
    };
    setSections((prev) => [...prev, newSection]);
    setOpenItems((prev) => [...prev, newSection.id]);
  }, []);

  // --- Save ---

  const handleSave = useCallback(() => {
    const validSections = sections.filter(
      (s) => s.title.trim() && s.content.trim(),
    );

    startSaveTransition(async () => {
      const result = await updateHybridPageSections(videoId, validSections);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.message);
      }
    });
  }, [sections, videoId]);

  // --- Tone update callback ---

  const handleToneSectionsUpdated = useCallback(
    (updatedSections: HybridSection[], tone: Tone) => {
      setSections(updatedSections);
      setCurrentTone(tone);
    },
    [],
  );

  // --- Render ---

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-base-content sm:text-lg">
            Page Sections
          </h2>
          <p className="mt-0.5 text-sm text-base-content/60">
            {sections.length} section{sections.length === 1 ? "" : "s"}
            {hasUnsavedChanges && (
              <span className="ml-2 text-warning">· Unsaved changes</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSection}
          >
            <PlusIcon className="h-4 w-4" />
            Add Section
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSaving || !hasUnsavedChanges}
            onClick={handleSave}
          >
            {isSaving ? (
              <SpinnerGapIcon className="h-4 w-4 animate-spin" />
            ) : (
              <FloppyDiskIcon className="h-4 w-4" />
            )}
            Save
          </Button>
        </div>
      </div>

      {/* Tone selector */}
      <ToneSelector
        videoId={videoId}
        currentTone={currentTone}
        currentSections={sections}
        isAiAvailable={isAiAvailable}
        onSectionsUpdated={handleToneSectionsUpdated}
      />

      {/* Sections list */}
      {sections.length === 0 && (
        <div className="rounded-lg border border-dashed border-base-300 p-8 text-center">
          <PencilSimpleIcon className="mx-auto h-8 w-8 text-base-content/30" />
          <p className="mt-2 text-sm text-base-content/60">
            No sections yet. Add one manually to get started.
          </p>
        </div>
      )}

      {sections.length > 0 && (
        <Accordion
          value={openItems}
          onValueChange={setOpenItems}
          multiple
          className="rounded-lg border"
        >
          {sections.map((section, index) => (
            <AccordionItem
              key={section.id}
              value={section.id}
              className="border-b px-4 last:border-b-0"
            >
              <AccordionTrigger>
                <span className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-base-200 text-xs font-semibold text-base-content/60">
                    {index + 1}
                  </span>
                  <span className="truncate text-sm">
                    {section.title || "Untitled"}
                  </span>
                  <Badge className="mr-2 shrink-0 rounded-full bg-base-200 px-2 py-0.5 text-[10px] text-base-content/50">
                  {section.type}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pt-4">
                <div className="space-y-3 pb-2">
                  {/* Title + Type row */}
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Field>
                      <FieldLabel
                        htmlFor={`title-${section.id}`}
                      >
                        Title
                      </FieldLabel>
                      <Input
                        id={`title-${section.id}`}
                        value={section.title}
                        onChange={(e) =>
                          updateSection(section.id, "title", e.target.value)
                        }
                        placeholder="Section title"
                        className="w-full"
                      />
                    </Field>
                    <Field>
                      <FieldLabel
                        htmlFor={`type-${section.id}`}
                      >
                        Type
                      </FieldLabel>
                      <Select
                        id={`type-${section.id}`}
                        value={section.type}
                        onValueChange={(value) => {
                          if (!value) return;
                          updateSection(section.id, "type", value)
                        }}
                      >
                        <SelectTrigger className="w-full max-w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Section type</SelectLabel>
                            {SECTION_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  {/* Content */}
                  <FieldSet>
                    <FieldLabel
                      htmlFor={`content-${section.id}`}
                    >
                      Content
                    </FieldLabel>
                    <Textarea
                      id={`content-${section.id}`}
                      value={section.content}
                      onChange={(e) =>
                        updateSection(section.id, "content", e.target.value)
                      }
                      rows={6}
                      placeholder="Section content (supports simple markdown: bullets, numbered lists)"
                    />
                  </FieldSet>

                  {/* Actions row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === 0}
                        onClick={() => moveSection(index, -1)}
                        aria-label="Move up"
                      >
                        <CaretUpIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === sections.length - 1}
                        onClick={() => moveSection(index, 1)}
                        aria-label="Move down"
                      >
                        <CaretDownIcon className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeSection(section.id)}
                    >
                      <TrashIcon />
                      Remove
                    </Button>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {/* Bottom save bar (sticky when scrolling) */}
      {hasUnsavedChanges && (
        <div className="sticky bottom-4 flex items-center justify-between rounded-lg border border-warning/30 bg-warning/10 backdrop-blur-xl p-3 shadow-md">
          <p className="text-sm text-base-content/70">
            You have unsaved changes
          </p>
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={handleSave}
          >
            {isSaving ? (
              <SpinnerGapIcon className="h-4 w-4 animate-spin" />
            ) : (
              <FloppyDiskIcon className="h-4 w-4" />
            )}
            Save changes
          </Button>
        </div>
      )}
    </section>
  );
}
