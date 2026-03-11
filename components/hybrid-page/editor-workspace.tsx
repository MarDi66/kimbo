"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import posthog from "posthog-js";
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  Copy,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { saveVideoEditorDraft } from "@/app/(dashboard)/dashboard/videos/actions";
import { isPostHogEnabled } from "@/lib/analytics/posthog-browser";
import {
  CORE_METADATA_TARGET_ID,
  aiHybridUpdateResponseSchema,
  type AIIntent,
  type HybridSection,
  type VideoEditorDraft,
} from "@/types/hybrid-sections";
import {
  createSectionFromTemplate,
  editorSectionTemplateTypes,
  editorSectionTemplates,
  getSectionExcerpt,
  mergeAcceptedAiTargets,
  normalizeVideoEditorDraft,
  type EditorSectionTemplateType,
} from "@/lib/hybrid-sections";

interface HybridPageEditorProps {
  videoId: string;
  initialDraft: VideoEditorDraft;
  isAiAvailable?: boolean;
  upgradeUrl?: string;
  quotaMessage?: string | null;
}

type PreviewState = {
  proposedDraft: VideoEditorDraft;
  changedTargetIds: string[];
  acceptedTargetIds: string[];
  summary: string;
  warnings: string[];
  allowStructuralChanges: boolean;
};

const aiIntentOptions: Array<{ value: AIIntent; label: string }> = [
  { value: "rewrite", label: "Rewrite" },
  { value: "shorten", label: "Shorten" },
  { value: "expand", label: "Expand" },
  { value: "simplify", label: "Simplify for beginners" },
  { value: "fix-accuracy", label: "Fix accuracy" },
  { value: "add-missing-details", label: "Add missing details from transcript" },
];

const sectionTypeOptions: Array<{ value: HybridSection["type"]; label: string }> = [
  { value: "summary", label: "Summary" },
  { value: "introduction", label: "Introduction" },
  { value: "audience", label: "Audience" },
  { value: "outcomes", label: "Outcomes" },
  { value: "takeaways", label: "Takeaways" },
  { value: "steps", label: "Steps" },
  { value: "tools", label: "Tools" },
  { value: "constraints", label: "Constraints" },
  { value: "time-required", label: "Time required" },
  { value: "troubleshooting", label: "Troubleshooting" },
  { value: "checklist", label: "Checklist" },
  { value: "faq", label: "FAQ" },
  { value: "custom", label: "Custom" },
];

function captureEditorEvent(eventName: string, properties?: Record<string, unknown>) {
  if (!isPostHogEnabled()) {
    return;
  }

  posthog.capture(eventName, properties);
}

function createSectionForType(type: HybridSection["type"]) {
  if (editorSectionTemplateTypes.includes(type as EditorSectionTemplateType)) {
    return createSectionFromTemplate(type as EditorSectionTemplateType);
  }

  return {
    id: `time-required-${crypto.randomUUID()}`,
    title: "Time Required",
    type: "time-required" as const,
    minutes: null,
  };
}

function cloneSectionWithNewId(section: HybridSection): HybridSection {
  return {
    ...structuredClone(section),
    id: `${section.id}-copy-${crypto.randomUUID()}`,
    title: `${section.title} Copy`,
  };
}

function getTargetLabel(targetId: string, draft: VideoEditorDraft) {
  if (targetId === CORE_METADATA_TARGET_ID) {
    return "Core metadata";
  }

  const section = draft.sections.find((item) => item.id === targetId);

  return section ? section.title : targetId;
}

function replaceSectionType(section: HybridSection, nextType: HybridSection["type"]) {
  if (section.type === nextType) {
    return section;
  }

  const nextSection = createSectionForType(nextType);

  return {
    ...nextSection,
    id: section.id,
    title: section.title,
  } as HybridSection;
}

export function HybridPageEditor({
  videoId,
  initialDraft,
  isAiAvailable = true,
  upgradeUrl = "/dashboard/billing",
  quotaMessage,
}: HybridPageEditorProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [savedDraft, setSavedDraft] = useState(initialDraft);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(
    initialDraft.sections[0]?.id ?? null,
  );
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiSelectedTargetIds, setAiSelectedTargetIds] = useState<string[]>([]);
  const [aiIntent, setAiIntent] = useState<AIIntent>("rewrite");
  const [aiInstruction, setAiInstruction] = useState("");
  const [allowStructuralChanges, setAllowStructuralChanges] = useState(false);
  const [aiErrorMessage, setAiErrorMessage] = useState<string | null>(null);
  const [upgradeActionUrl, setUpgradeActionUrl] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSaving, startSaving] = useTransition();

  const normalizedDraft = useMemo(() => normalizeVideoEditorDraft(draft), [draft]);
  const normalizedSavedDraft = useMemo(
    () => normalizeVideoEditorDraft(savedDraft),
    [savedDraft],
  );
  const isDirty =
    JSON.stringify(normalizedDraft) !== JSON.stringify(normalizedSavedDraft);
  const hasSelectedSectionTarget = aiSelectedTargetIds.some(
    (targetId) => targetId !== CORE_METADATA_TARGET_ID,
  );

  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const mutateDraft = (nextDraft: VideoEditorDraft) => {
    setDraft(nextDraft);
    setPreview(null);
    setAiErrorMessage(null);
  };

  const updateMetadata = (field: keyof VideoEditorDraft["metadata"], value: string) => {
    mutateDraft({
      ...draft,
      metadata: {
        ...draft.metadata,
        [field]: value,
      },
    });
  };

  const updateSection = (
    sectionId: string,
    updater: (section: HybridSection) => HybridSection,
  ) => {
    mutateDraft({
      ...draft,
      sections: draft.sections.map((section) =>
        section.id === sectionId ? updater(section) : section,
      ),
    });
  };

  const updateTypedSection = <T extends HybridSection>(
    sectionId: string,
    updater: (section: T) => T,
  ) => {
    updateSection(sectionId, (current) => updater(current as T));
  };

  const addSection = (type: EditorSectionTemplateType) => {
    const nextSection = createSectionFromTemplate(type);

    mutateDraft({
      ...draft,
      sections: [...draft.sections, nextSection],
    });
    setExpandedSectionId(nextSection.id);
    setShowTemplatePicker(false);
    captureEditorEvent("video_editor_section_added", {
      template_type: type,
      video_id: videoId,
    });
  };

  const deleteSection = (sectionId: string) => {
    const section = draft.sections.find((item) => item.id === sectionId);

    mutateDraft({
      ...draft,
      sections: draft.sections.filter((item) => item.id !== sectionId),
    });
    setExpandedSectionId((current) => (current === sectionId ? null : current));
    captureEditorEvent("video_editor_section_deleted", {
      section_id: sectionId,
      section_type: section?.type,
      video_id: videoId,
    });
  };

  const duplicateSection = (sectionId: string) => {
    const source = draft.sections.find((item) => item.id === sectionId);

    if (!source) {
      return;
    }

    const duplicated = cloneSectionWithNewId(source);
    const sourceIndex = draft.sections.findIndex((item) => item.id === sectionId);
    const nextSections = [...draft.sections];
    nextSections.splice(sourceIndex + 1, 0, duplicated);

    mutateDraft({
      ...draft,
      sections: nextSections,
    });
    setExpandedSectionId(duplicated.id);
  };

  const moveSection = (sectionId: string, direction: "up" | "down") => {
    const index = draft.sections.findIndex((item) => item.id === sectionId);
    const nextIndex = direction === "up" ? index - 1 : index + 1;

    if (index < 0 || nextIndex < 0 || nextIndex >= draft.sections.length) {
      return;
    }

    const nextSections = [...draft.sections];
    [nextSections[index], nextSections[nextIndex]] = [
      nextSections[nextIndex],
      nextSections[index],
    ];

    mutateDraft({
      ...draft,
      sections: nextSections,
    });
  };

  const toggleAiTarget = (targetId: string) => {
    setAiSelectedTargetIds((current) =>
      current.includes(targetId)
        ? current.filter((item) => item !== targetId)
        : [...current, targetId],
    );
  };

  const openAiPanel = (targetIds: string[]) => {
    setAiPanelOpen(true);
    setAiSelectedTargetIds(targetIds);
    setAiErrorMessage(null);
    setUpgradeActionUrl(null);
  };

  const submitAiPreview = async () => {
    if (!isAiAvailable) {
      return;
    }

    if (aiSelectedTargetIds.length === 0) {
      setAiErrorMessage("Select at least one target for AI.");
      return;
    }

    setIsAiLoading(true);
    setAiErrorMessage(null);
    setUpgradeActionUrl(null);

    try {
      const response = await fetch("/api/hybrid-pages/ai-update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoId,
          currentDraft: normalizedDraft,
          selectedTargetIds: aiSelectedTargetIds,
          intent: aiIntent,
          instruction: aiInstruction.trim(),
          allowStructuralChanges:
            allowStructuralChanges && hasSelectedSectionTarget,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const errorCode =
          payload && typeof payload?.code === "string" ? payload.code : null;
        const serverUpgradeUrl =
          payload && typeof payload?.upgradeUrl === "string"
            ? payload.upgradeUrl
            : null;
        const serverError =
          payload && typeof payload?.error === "string"
            ? payload.error
            : "Failed to request AI preview.";

        if (errorCode === "quota_exceeded") {
          captureEditorEvent("video_editor_ai_quota_blocked", { video_id: videoId });
          setUpgradeActionUrl(serverUpgradeUrl || upgradeUrl);
        }

        setAiErrorMessage(serverError);
        return;
      }

      const parsedPayload = aiHybridUpdateResponseSchema.safeParse(payload);

      if (!parsedPayload.success) {
        setAiErrorMessage("Received an invalid response from the AI endpoint.");
        return;
      }

      setPreview({
        ...parsedPayload.data,
        acceptedTargetIds: parsedPayload.data.changedTargetIds,
        allowStructuralChanges: allowStructuralChanges && hasSelectedSectionTarget,
      });
      setAiPanelOpen(false);
      captureEditorEvent("video_editor_ai_preview_requested", {
        video_id: videoId,
        target_count: aiSelectedTargetIds.length,
        intent: aiIntent,
        allow_structural_changes: allowStructuralChanges && hasSelectedSectionTarget,
      });
    } catch (error) {
      console.error("Failed to request AI preview:", error);
      setAiErrorMessage("Unable to reach the AI update service. Please try again.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const acceptAllPreview = () => {
    if (!preview) {
      return;
    }

    setDraft(preview.proposedDraft);
    setPreview(null);
    captureEditorEvent("video_editor_ai_preview_accepted", {
      video_id: videoId,
      mode: "all",
      changed_target_count: preview.changedTargetIds.length,
    });
  };

  const acceptSelectedPreviewTargets = () => {
    if (!preview) {
      return;
    }

    if (preview.allowStructuralChanges) {
      acceptAllPreview();
      return;
    }

    const nextDraft = mergeAcceptedAiTargets({
      currentDraft: draft,
      proposedDraft: preview.proposedDraft,
      acceptedTargetIds: preview.acceptedTargetIds,
    });

    setDraft(nextDraft);
    setPreview(null);
    captureEditorEvent("video_editor_ai_preview_accepted", {
      video_id: videoId,
      mode: "partial",
      changed_target_count: preview.acceptedTargetIds.length,
    });
  };

  const rejectPreview = () => {
    setPreview(null);
    captureEditorEvent("video_editor_ai_preview_rejected", { video_id: videoId });
  };

  const discardChanges = () => {
    setDraft(savedDraft);
    setPreview(null);
    setAiErrorMessage(null);
  };

  const saveChanges = () => {
    startSaving(async () => {
      const draftToSave = normalizeVideoEditorDraft(draft);
      const result = await saveVideoEditorDraft(videoId, draftToSave);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setDraft(draftToSave);
      setSavedDraft(draftToSave);
      setPreview(null);
      toast.success(result.message || "Changes saved");
      captureEditorEvent("video_editor_manual_saved", {
        video_id: videoId,
        section_count: draftToSave.sections.length,
      });
    });
  };

  return (
    <section className="space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-base-content sm:text-lg">
                Core Metadata
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => openAiPanel([CORE_METADATA_TARGET_ID])}
                disabled={!isAiAvailable}
              >
                <Sparkles className="h-4 w-4" />
                Ask AI
              </button>
            </div>
            <p className="text-sm text-base-content/70">
              Edit the framing fields that control the public page, slug, and AI
              summary context.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-medium text-base-content">Title</span>
            <input
              value={draft.metadata.title}
              onChange={(event) => updateMetadata("title", event.target.value)}
              className="input w-full"
              placeholder="Video title"
            />
          </label>

          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-medium text-base-content">
              Description
            </span>
            <textarea
              value={draft.metadata.description}
              onChange={(event) => updateMetadata("description", event.target.value)}
              rows={4}
              className="textarea w-full resize-y"
              placeholder="Short description of the video"
            />
          </label>

          <label className="space-y-2 sm:col-span-2">
            <span className="text-sm font-medium text-base-content">
              Target question
            </span>
            <input
              value={draft.metadata.targetQuestion}
              onChange={(event) =>
                updateMetadata("targetQuestion", event.target.value)
              }
              className="input w-full"
              placeholder="What does this video answer?"
            />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium text-base-content">
              Meta title
            </span>
            <input
              value={draft.metadata.metaTitle}
              onChange={(event) => updateMetadata("metaTitle", event.target.value)}
              className="input w-full"
              maxLength={70}
              placeholder="Optional search title"
            />
            <span className="text-xs text-base-content/60">
              {draft.metadata.metaTitle.length}/70
            </span>
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium text-base-content">
              Meta description
            </span>
            <textarea
              value={draft.metadata.metaDescription}
              onChange={(event) =>
                updateMetadata("metaDescription", event.target.value)
              }
              rows={3}
              maxLength={160}
              className="textarea w-full resize-none"
              placeholder="Optional search description"
            />
            <span className="text-xs text-base-content/60">
              {draft.metadata.metaDescription.length}/160
            </span>
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-base-content sm:text-lg">
              Sections
            </h2>
            <p className="text-sm text-base-content/70">
              Keep the page scannable by editing one section at a time. Use AI for
              targeted rewrites or edit directly when you already know the fix.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setAiPanelOpen((current) => !current);
                if (aiSelectedTargetIds.length === 0 && draft.sections[0]?.id) {
                  setAiSelectedTargetIds([draft.sections[0].id]);
                }
              }}
              disabled={!isAiAvailable}
            >
              <WandSparkles className="h-4 w-4" />
              AI assistant
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowTemplatePicker((current) => !current)}
            >
              <Plus className="h-4 w-4" />
              Add section
            </button>
          </div>
        </div>

        {showTemplatePicker && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {editorSectionTemplates.map((template) => (
              <button
                key={template.type}
                type="button"
                className="btn btn-outline justify-start"
                onClick={() => addSection(template.type)}
              >
                {template.label}
              </button>
            ))}
          </div>
        )}

        {aiPanelOpen && (
          <div className="mt-4 rounded-xl border border-base-300 bg-base-200/40 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-base-content sm:text-base">
                  AI Assistant
                </h3>
                <p className="mt-1 text-sm text-base-content/70">
                  AI only edits the selected targets. Nothing is saved until you
                  accept the preview and click save.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAiPanelOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <span className="text-sm font-medium text-base-content">
                  Targets
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={aiSelectedTargetIds.includes(CORE_METADATA_TARGET_ID)}
                      onChange={() => toggleAiTarget(CORE_METADATA_TARGET_ID)}
                      className="checkbox checkbox-sm"
                    />
                    Core metadata
                  </label>

                  {draft.sections.map((section) => (
                    <label
                      key={section.id}
                      className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={aiSelectedTargetIds.includes(section.id)}
                        onChange={() => toggleAiTarget(section.id)}
                        className="checkbox checkbox-sm"
                      />
                      <span className="truncate">{section.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="space-y-2">
                <span className="text-sm font-medium text-base-content">Intent</span>
                <select
                  value={aiIntent}
                  onChange={(event) => setAiIntent(event.target.value as AIIntent)}
                  className="select w-full"
                >
                  {aiIntentOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-base-content">
                  Extra instruction
                </span>
                <textarea
                  value={aiInstruction}
                  onChange={(event) => setAiInstruction(event.target.value)}
                  rows={4}
                  className="textarea w-full resize-y"
                  placeholder="Optional: tell AI what to emphasize, simplify, or leave untouched."
                />
              </label>

              <label className="flex items-center gap-3 text-sm text-base-content/80">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={allowStructuralChanges}
                  onChange={(event) => setAllowStructuralChanges(event.target.checked)}
                  disabled={!hasSelectedSectionTarget}
                />
                Allow add, remove, or reorder within the selected sections
              </label>

              {aiErrorMessage && (
                <div className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-sm text-error">
                  {aiErrorMessage}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="btn"
                  onClick={submitAiPreview}
                  disabled={isAiLoading || !isAiAvailable}
                >
                  {isAiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating preview...
                    </>
                  ) : (
                    <>
                      <Bot className="h-4 w-4" />
                      Preview AI changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isAiAvailable && (
          <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            <p>
              {quotaMessage ||
                "AI updates are unavailable because your monthly credits are exhausted."}
            </p>
            <Link href={upgradeUrl} className="link mt-2 inline-flex text-sm">
              Upgrade to Pro
            </Link>
          </div>
        )}

        {upgradeActionUrl && (
          <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            <p>Need more AI credits to continue editing with AI.</p>
            <Link href={upgradeActionUrl} className="link mt-2 inline-flex text-sm">
              Upgrade to Pro
            </Link>
          </div>
        )}

        {preview && (
          <div className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-base-content sm:text-base">
                  AI Preview
                </h3>
                <p className="text-sm text-base-content/70">{preview.summary}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={rejectPreview}
                >
                  <X className="h-4 w-4" />
                  Reject
                </button>
                {!preview.allowStructuralChanges && preview.changedTargetIds.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={acceptSelectedPreviewTargets}
                    disabled={preview.acceptedTargetIds.length === 0}
                  >
                    <Check className="h-4 w-4" />
                    Accept selected
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={acceptAllPreview}
                >
                  <Check className="h-4 w-4" />
                  Accept all
                </button>
              </div>
            </div>

            {preview.warnings.length > 0 && (
              <div className="mt-3 space-y-2">
                {preview.warnings.map((warning) => (
                  <div
                    key={warning}
                    className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning"
                  >
                    {warning}
                  </div>
                ))}
              </div>
            )}

            {preview.changedTargetIds.length > 0 && (
              <div className="mt-4 space-y-2">
                <span className="text-sm font-medium text-base-content">
                  Changed targets
                </span>
                <div className="space-y-2">
                  {preview.changedTargetIds.map((targetId) => (
                    <label
                      key={targetId}
                      className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                    >
                      {!preview.allowStructuralChanges &&
                      preview.changedTargetIds.length > 1 ? (
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          checked={preview.acceptedTargetIds.includes(targetId)}
                          onChange={() =>
                            setPreview((current) =>
                              current
                                ? {
                                    ...current,
                                    acceptedTargetIds: current.acceptedTargetIds.includes(
                                      targetId,
                                    )
                                      ? current.acceptedTargetIds.filter(
                                          (item) => item !== targetId,
                                        )
                                      : [...current.acceptedTargetIds, targetId],
                                  }
                                : current,
                            )
                          }
                        />
                      ) : (
                        <span className="badge badge-primary badge-outline">Preview</span>
                      )}
                      <span>{getTargetLabel(targetId, preview.proposedDraft)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 space-y-3">
          {draft.sections.length === 0 && (
            <div className="rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-base-content/70">
              No sections yet. Add one manually or ask AI to generate targeted
              changes from the transcript.
            </div>
          )}

          {draft.sections.map((section, index) => {
            const isExpanded = expandedSectionId === section.id;
            const isPreviewChanged = preview?.changedTargetIds.includes(section.id);

            return (
              <article
                key={section.id}
                className={`rounded-xl border p-4 shadow-sm transition-colors ${
                  isPreviewChanged
                    ? "border-primary/40 bg-primary/5"
                    : "border-base-300 bg-base-100"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-outline">{index + 1}</span>
                      <h3 className="text-sm font-semibold text-base-content sm:text-base">
                        {section.title}
                      </h3>
                      <span className="rounded-full bg-base-200 px-2 py-0.5 text-xs text-base-content/70">
                        {section.type}
                      </span>
                    </div>
                    <p className="text-sm text-base-content/70">
                      {getSectionExcerpt(section)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        setExpandedSectionId((current) =>
                          current === section.id ? null : section.id,
                        )
                      }
                    >
                      {isExpanded ? "Collapse" : "Edit"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openAiPanel([section.id])}
                      disabled={!isAiAvailable}
                    >
                      <Sparkles className="h-4 w-4" />
                      Ask AI
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => duplicateSection(section.id)}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => moveSection(section.id, "up")}
                      disabled={index === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => moveSection(section.id, "down")}
                      disabled={index === draft.sections.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm text-error"
                      onClick={() => deleteSection(section.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 space-y-4 border-t border-base-300 pt-4">
                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
                      <label className="space-y-2">
                        <span className="text-sm font-medium text-base-content">
                          Section title
                        </span>
                        <input
                          value={section.title}
                          onChange={(event) =>
                            updateSection(section.id, (current) => ({
                              ...current,
                              title: event.target.value,
                            }))
                          }
                          className="input w-full"
                        />
                      </label>

                      <label className="space-y-2">
                        <span className="text-sm font-medium text-base-content">
                          Section type
                        </span>
                        <select
                          value={section.type}
                          onChange={(event) =>
                            updateSection(section.id, (current) =>
                              replaceSectionType(
                                current,
                                event.target.value as HybridSection["type"],
                              ),
                            )
                          }
                          className="select w-full"
                        >
                          {sectionTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {(section.type === "summary" ||
                      section.type === "introduction" ||
                      section.type === "audience" ||
                      section.type === "custom") && (
                      <label className="space-y-2">
                        <span className="text-sm font-medium text-base-content">
                          Content
                        </span>
                        <textarea
                          value={section.content}
                          onChange={(event) =>
                            updateSection(section.id, (current) => ({
                              ...current,
                              content: event.target.value,
                            }))
                          }
                          rows={6}
                          className="textarea w-full resize-y"
                        />
                      </label>
                    )}

                    {(section.type === "outcomes" ||
                      section.type === "takeaways" ||
                      section.type === "constraints" ||
                      section.type === "checklist") && (
                      <div className="space-y-3">
                        {section.items.map((item, itemIndex) => (
                          <div key={`${section.id}-${itemIndex}`} className="flex gap-2">
                            <input
                              value={item}
                              onChange={(event) =>
                                updateTypedSection<typeof section>(section.id, (current) => ({
                                  ...current,
                                  items: current.items.map((value, indexValue) =>
                                    indexValue === itemIndex
                                      ? event.target.value
                                      : value,
                                  ),
                                }))
                              }
                              className="input flex-1"
                              placeholder={`Item ${itemIndex + 1}`}
                            />
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm text-error"
                              onClick={() =>
                                updateTypedSection<typeof section>(section.id, (current) => ({
                                  ...current,
                                  items:
                                    current.items.length === 1
                                      ? [""]
                                      : current.items.filter(
                                          (_value, indexValue) =>
                                            indexValue !== itemIndex,
                                        ),
                                }))
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              items: [...current.items, ""],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add item
                        </button>
                      </div>
                    )}

                    {section.type === "steps" && (
                      <div className="space-y-3">
                        {section.items.map((item, itemIndex) => (
                          <div
                            key={`${section.id}-${itemIndex}`}
                            className="rounded-lg border border-base-300 p-3"
                          >
                            <div className="grid gap-3">
                              <input
                              value={item.title}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? { ...value, title: event.target.value }
                                        : value,
                                    ),
                                  }))
                                }
                                className="input w-full"
                                placeholder={`Step ${itemIndex + 1} title`}
                              />
                              <textarea
                              value={item.description}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? {
                                            ...value,
                                            description: event.target.value,
                                          }
                                        : value,
                                    ),
                                  }))
                                }
                                rows={3}
                                className="textarea w-full resize-y"
                                placeholder="Describe this step"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm text-error"
                                  onClick={() =>
                                    updateTypedSection<typeof section>(section.id, (current) => ({
                                      ...current,
                                      items:
                                        current.items.length === 1
                                          ? [{ title: "", description: "" }]
                                          : current.items.filter(
                                              (_value, indexValue) =>
                                                indexValue !== itemIndex,
                                            ),
                                    }))
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Remove step
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              items: [
                                ...current.items,
                                { title: "", description: "" },
                              ],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add step
                        </button>
                      </div>
                    )}

                    {section.type === "tools" && (
                      <div className="space-y-3">
                        {section.items.map((item, itemIndex) => (
                          <div
                            key={`${section.id}-${itemIndex}`}
                            className="rounded-lg border border-base-300 p-3"
                          >
                            <div className="grid gap-3">
                              <input
                              value={item.name}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? { ...value, name: event.target.value }
                                        : value,
                                    ),
                                  }))
                                }
                                className="input w-full"
                                placeholder="Tool name"
                              />
                              <input
                              value={item.url || ""}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? { ...value, url: event.target.value }
                                        : value,
                                    ),
                                  }))
                                }
                                className="input w-full"
                                placeholder="https://example.com"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm text-error"
                                  onClick={() =>
                                    updateTypedSection<typeof section>(section.id, (current) => ({
                                      ...current,
                                      items:
                                        current.items.length === 1
                                          ? [{ name: "", url: "" }]
                                          : current.items.filter(
                                              (_value, indexValue) =>
                                                indexValue !== itemIndex,
                                            ),
                                    }))
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Remove tool
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              items: [...current.items, { name: "", url: "" }],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add tool
                        </button>
                      </div>
                    )}

                    {section.type === "troubleshooting" && (
                      <div className="space-y-3">
                        {section.items.map((item, itemIndex) => (
                          <div
                            key={`${section.id}-${itemIndex}`}
                            className="rounded-lg border border-base-300 p-3"
                          >
                            <div className="grid gap-3">
                              <input
                              value={item.problem}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? {
                                            ...value,
                                            problem: event.target.value,
                                          }
                                        : value,
                                    ),
                                  }))
                                }
                                className="input w-full"
                                placeholder="Problem"
                              />
                              <textarea
                              value={item.fix}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? { ...value, fix: event.target.value }
                                        : value,
                                    ),
                                  }))
                                }
                                rows={3}
                                className="textarea w-full resize-y"
                                placeholder="Fix"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm text-error"
                                  onClick={() =>
                                    updateTypedSection<typeof section>(section.id, (current) => ({
                                      ...current,
                                      items:
                                        current.items.length === 1
                                          ? [{ problem: "", fix: "" }]
                                          : current.items.filter(
                                              (_value, indexValue) =>
                                                indexValue !== itemIndex,
                                            ),
                                    }))
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Remove item
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              items: [
                                ...current.items,
                                { problem: "", fix: "" },
                              ],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add item
                        </button>
                      </div>
                    )}

                    {section.type === "faq" && (
                      <div className="space-y-3">
                        {section.items.map((item, itemIndex) => (
                          <div
                            key={`${section.id}-${itemIndex}`}
                            className="rounded-lg border border-base-300 p-3"
                          >
                            <div className="grid gap-3">
                              <input
                              value={item.question}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? {
                                            ...value,
                                            question: event.target.value,
                                          }
                                        : value,
                                    ),
                                  }))
                                }
                                className="input w-full"
                                placeholder="Question"
                              />
                              <textarea
                              value={item.answer}
                              onChange={(event) =>
                                  updateTypedSection<typeof section>(section.id, (current) => ({
                                    ...current,
                                    items: current.items.map((value, indexValue) =>
                                      indexValue === itemIndex
                                        ? { ...value, answer: event.target.value }
                                        : value,
                                    ),
                                  }))
                                }
                                rows={3}
                                className="textarea w-full resize-y"
                                placeholder="Answer"
                              />
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm text-error"
                                  onClick={() =>
                                    updateTypedSection<typeof section>(section.id, (current) => ({
                                      ...current,
                                      items:
                                        current.items.length === 1
                                          ? [{ question: "", answer: "" }]
                                          : current.items.filter(
                                              (_value, indexValue) =>
                                                indexValue !== itemIndex,
                                            ),
                                    }))
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Remove item
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              items: [
                                ...current.items,
                                { question: "", answer: "" },
                              ],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add question
                        </button>
                      </div>
                    )}

                    {section.type === "time-required" && (
                      <label className="space-y-2">
                        <span className="text-sm font-medium text-base-content">
                          Minutes
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={section.minutes ?? ""}
                          onChange={(event) =>
                            updateTypedSection<typeof section>(section.id, (current) => ({
                              ...current,
                              minutes: event.target.value
                                ? Number.parseInt(event.target.value, 10)
                                : null,
                            }))
                          }
                          className="input w-full"
                          placeholder="e.g. 15"
                        />
                      </label>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <div className="sticky bottom-3 z-10 rounded-2xl border border-base-300 bg-base-100/95 p-4 shadow-lg backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-base-content/70">
            {isDirty
              ? "You have unsaved editor changes."
              : "All editor changes are saved locally."}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={discardChanges}
              disabled={!isDirty || isSaving}
            >
              Discard
            </button>
            <button
              type="button"
              className="btn"
              onClick={saveChanges}
              disabled={!isDirty || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
