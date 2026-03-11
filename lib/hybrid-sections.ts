import { z } from "zod";
import { slugify } from "@/lib/utils";
import type { HybridPage, Video } from "@/types/database";
import {
  CORE_METADATA_TARGET_ID,
  hybridSectionsSchema,
  videoEditorDraftSchema,
  type HybridFaqSection,
  type HybridSection,
  type HybridToolsSection,
  type VideoEditorDraft,
  type VideoEditorMetadata,
} from "@/types/hybrid-sections";

const legacyStoredSectionSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(40),
  content: z.string().max(20000),
});

export const editorSectionTemplateTypes = [
  "summary",
  "introduction",
  "audience",
  "outcomes",
  "takeaways",
  "steps",
  "tools",
  "constraints",
  "troubleshooting",
  "checklist",
  "faq",
  "custom",
] as const;

export type EditorSectionTemplateType =
  (typeof editorSectionTemplateTypes)[number];

export const editorSectionTemplates: Array<{
  type: EditorSectionTemplateType;
  label: string;
}> = [
  { type: "summary", label: "Summary" },
  { type: "introduction", label: "Introduction" },
  { type: "audience", label: "Audience" },
  { type: "outcomes", label: "Outcomes" },
  { type: "takeaways", label: "Takeaways" },
  { type: "steps", label: "Steps" },
  { type: "tools", label: "Tools" },
  { type: "constraints", label: "Constraints" },
  { type: "troubleshooting", label: "Troubleshooting" },
  { type: "checklist", label: "Checklist" },
  { type: "faq", label: "FAQ" },
  { type: "custom", label: "Custom" },
];

function trimString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => trimString(item))
    .filter(Boolean);
}

function asStepsArray(
  value: unknown,
): { title: string; description: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      title: trimString(item?.title),
      description: trimString(item?.description),
    }))
    .filter((item) => item.title || item.description);
}

function asToolsArray(value: unknown): { name: string; url?: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      name: trimString(item?.name),
      url: trimString(item?.url) || undefined,
    }))
    .filter((item) => item.name);
}

function asTroubleshootingArray(
  value: unknown,
): { problem: string; fix: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      problem: trimString(item?.problem),
      fix: trimString(item?.fix),
    }))
    .filter((item) => item.problem || item.fix);
}

function asFaqArray(value: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      question: trimString(item?.question),
      answer: trimString(item?.answer),
    }))
    .filter((item) => item.question || item.answer);
}

function createSectionId(seed: string, fallbackPrefix = "section") {
  const slug = slugify(seed);
  if (slug) return slug;
  return `${fallbackPrefix}-${crypto.randomUUID()}`;
}

function sanitizeSectionId(id: string, title: string, type: string) {
  return createSectionId(id || `${type}-${title}` || type);
}

function normalizeSectionTitle(title: string, fallback: string) {
  return title.trim() || fallback;
}

function parseBulletItems(content: string) {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, "").trim())
    .filter(Boolean);
}

function parseStepsContent(content: string) {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cleaned = line.replace(/^\d+\.\s+/, "");
      const match = cleaned.match(/^(.+?)(?:\s+-\s+|\s+—\s+)(.+)$/);

      if (match) {
        return {
          title: match[1].trim(),
          description: match[2].trim(),
        };
      }

      return {
        title: cleaned,
        description: "",
      };
    })
    .filter((item) => item.title || item.description);
}

function parseToolsContent(content: string) {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s+/, ""))
    .map((line) => {
      const match = line.match(/^(.*?)\s+\((https?:\/\/[^)]+)\)$/);
      if (match) {
        return {
          name: match[1].trim(),
          url: match[2].trim(),
        };
      }

      return { name: line.trim() };
    })
    .filter((item) => item.name);
}

function parseTroubleshootingContent(content: string) {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const items: { problem: string; fix: string }[] = [];
  let current: { problem: string; fix: string } | null = null;

  for (const line of lines) {
    if (/^-?\s*problem:/i.test(line)) {
      if (current && (current.problem || current.fix)) {
        items.push(current);
      }
      current = {
        problem: line.replace(/^-?\s*problem:/i, "").trim(),
        fix: "",
      };
      continue;
    }

    if (/^fix:/i.test(line)) {
      current = current || { problem: "", fix: "" };
      current.fix = line.replace(/^fix:/i, "").trim();
      continue;
    }

    if (!current) {
      current = { problem: line, fix: "" };
      continue;
    }

    if (!current.fix) {
      current.fix = line;
    } else {
      current.fix = `${current.fix}\n${line}`;
    }
  }

  if (current && (current.problem || current.fix)) {
    items.push(current);
  }

  return items;
}

function parseFaqContent(content: string) {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const items: { question: string; answer: string }[] = [];
  let current: { question: string; answer: string } | null = null;

  for (const line of lines) {
    if (/^-?\s*q:/i.test(line)) {
      if (current && (current.question || current.answer)) {
        items.push(current);
      }
      current = {
        question: line.replace(/^-?\s*q:/i, "").trim(),
        answer: "",
      };
      continue;
    }

    if (/^a:/i.test(line)) {
      current = current || { question: "", answer: "" };
      current.answer = line.replace(/^a:/i, "").trim();
      continue;
    }

    if (!current) {
      current = { question: line, answer: "" };
      continue;
    }

    if (!current.answer) {
      current.answer = line;
    } else {
      current.answer = `${current.answer}\n${line}`;
    }
  }

  if (current && (current.question || current.answer)) {
    items.push(current);
  }

  return items;
}

function parseMinutes(content: string) {
  const match = content.match(/(\d{1,3})/);
  if (!match) return null;

  const parsed = Number.parseInt(match[1], 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function normalizeSection(section: HybridSection): HybridSection {
  const title = normalizeSectionTitle(section.title, "Untitled Section");
  const id = sanitizeSectionId(section.id, title, section.type);

  switch (section.type) {
    case "summary":
    case "introduction":
    case "audience":
    case "custom":
      return {
        ...section,
        id,
        title,
        content: section.content.trim(),
      };
    case "outcomes":
    case "takeaways":
    case "constraints":
    case "checklist":
      return {
        ...section,
        id,
        title,
        items: section.items.map((item) => item.trim()).filter(Boolean),
      };
    case "steps":
      return {
        ...section,
        id,
        title,
        items: section.items
          .map((item) => ({
            title: item.title.trim(),
            description: item.description.trim(),
          }))
          .filter((item) => item.title || item.description),
      };
    case "tools":
      return {
        ...section,
        id,
        title,
        items: section.items
          .map((item) => ({
            name: item.name.trim(),
            url: item.url?.trim() || undefined,
          }))
          .filter((item) => item.name),
      };
    case "troubleshooting":
      return {
        ...section,
        id,
        title,
        items: section.items
          .map((item) => ({
            problem: item.problem.trim(),
            fix: item.fix.trim(),
          }))
          .filter((item) => item.problem || item.fix),
      };
    case "faq":
      return {
        ...section,
        id,
        title,
        items: section.items
          .map((item) => ({
            question: item.question.trim(),
            answer: item.answer.trim(),
          }))
          .filter((item) => item.question || item.answer),
      };
    case "time-required":
      return {
        ...section,
        id,
        title,
        minutes:
          typeof section.minutes === "number" && !Number.isNaN(section.minutes)
            ? Math.max(0, Math.min(600, Math.floor(section.minutes)))
            : null,
      };
  }
}

function legacyStoredSectionToTypedSection(
  value: z.infer<typeof legacyStoredSectionSchema>,
): HybridSection {
  const normalizedType = value.type.trim().toLowerCase();

  if (value.id === "introduction") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "introduction",
      content: value.content,
    });
  }

  if (value.id === "who-its-for") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "audience",
      content: value.content,
    });
  }

  if (value.id === "key-outcomes") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "outcomes",
      items: parseBulletItems(value.content),
    });
  }

  if (value.id === "key-takeaways") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "takeaways",
      items: parseBulletItems(value.content),
    });
  }

  if (value.id === "notes") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "constraints",
      items: parseBulletItems(value.content),
    });
  }

  if (value.id === "time-required") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "time-required",
      minutes: parseMinutes(value.content),
    });
  }

  if (value.id === "checklist") {
    return normalizeSection({
      id: value.id,
      title: value.title,
      type: "checklist",
      items: parseBulletItems(value.content),
    });
  }

  switch (normalizedType) {
    case "steps":
      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "steps",
        items: parseStepsContent(value.content),
      });
    case "tools":
      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "tools",
        items: parseToolsContent(value.content),
      });
    case "faq":
      if (value.id === "troubleshooting") {
        return normalizeSection({
          id: value.id,
          title: value.title,
          type: "troubleshooting",
          items: parseTroubleshootingContent(value.content),
        });
      }

      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "faq",
        items: parseFaqContent(value.content),
      });
    case "summary":
      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "summary",
        content: value.content,
      });
    case "notes":
      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "custom",
        content: value.content,
      });
    default:
      return normalizeSection({
        id: value.id,
        title: value.title,
        type: "custom",
        content: value.content,
      });
  }
}

export function createSectionFromTemplate(
  type: EditorSectionTemplateType,
): HybridSection {
  switch (type) {
    case "summary":
      return {
        id: createSectionId("summary"),
        title: "Summary",
        type: "summary",
        content: "",
      };
    case "introduction":
      return {
        id: createSectionId("introduction"),
        title: "Introduction",
        type: "introduction",
        content: "",
      };
    case "audience":
      return {
        id: createSectionId("audience"),
        title: "Who It's For",
        type: "audience",
        content: "",
      };
    case "outcomes":
      return {
        id: createSectionId("outcomes"),
        title: "Key Outcomes",
        type: "outcomes",
        items: [""],
      };
    case "takeaways":
      return {
        id: createSectionId("takeaways"),
        title: "Key Takeaways",
        type: "takeaways",
        items: [""],
      };
    case "steps":
      return {
        id: createSectionId("steps"),
        title: "Steps",
        type: "steps",
        items: [{ title: "", description: "" }],
      };
    case "tools":
      return {
        id: createSectionId("tools"),
        title: "Tools",
        type: "tools",
        items: [{ name: "", url: "" }],
      };
    case "constraints":
      return {
        id: createSectionId("constraints"),
        title: "Important Notes",
        type: "constraints",
        items: [""],
      };
    case "troubleshooting":
      return {
        id: createSectionId("troubleshooting"),
        title: "Troubleshooting",
        type: "troubleshooting",
        items: [{ problem: "", fix: "" }],
      };
    case "checklist":
      return {
        id: createSectionId("checklist"),
        title: "Checklist",
        type: "checklist",
        items: [""],
      };
    case "faq":
      return {
        id: createSectionId("faq"),
        title: "FAQ",
        type: "faq",
        items: [{ question: "", answer: "" }],
      };
    case "custom":
      return {
        id: createSectionId("custom"),
        title: "Custom Section",
        type: "custom",
        content: "",
      };
  }
}

function pushSection(sections: HybridSection[], section: HybridSection | null) {
  if (!section) return;

  const normalized = normalizeSection(section);

  if (sectionIsEmpty(normalized)) {
    return;
  }

  if (sections.some((item) => item.id === normalized.id)) {
    sections.push({
      ...normalized,
      id: createSectionId(`${normalized.id}-${sections.length + 1}`),
    });
    return;
  }

  sections.push(normalized);
}

export function parseSectionsFromDb(value: unknown): HybridSection[] | null {
  const parsedCurrent = hybridSectionsSchema.safeParse(value);

  if (parsedCurrent.success) {
    return parsedCurrent.data.map(normalizeSection);
  }

  if (!Array.isArray(value)) {
    return null;
  }

  const sections: HybridSection[] = [];

  for (const item of value) {
    const parsedLegacy = legacyStoredSectionSchema.safeParse(item);
    if (!parsedLegacy.success) {
      return null;
    }

    pushSection(sections, legacyStoredSectionToTypedSection(parsedLegacy.data));
  }

  return sections;
}

export function deriveSectionsFromLegacyHybridPage(
  hybridPage: HybridPage | null,
): HybridSection[] {
  if (!hybridPage) {
    return [];
  }

  const sections: HybridSection[] = [];

  pushSection(sections, {
    id: "summary",
    title: "Summary",
    type: "summary",
    content: hybridPage.summary || "",
  });

  pushSection(sections, {
    id: "introduction",
    title: "Introduction",
    type: "introduction",
    content: hybridPage.introduction || "",
  });

  pushSection(sections, {
    id: "who-its-for",
    title: "Who It's For",
    type: "audience",
    content: hybridPage.who_its_for || "",
  });

  pushSection(sections, {
    id: "key-outcomes",
    title: "Key Outcomes",
    type: "outcomes",
    items: asStringArray(hybridPage.key_outcomes),
  });

  pushSection(sections, {
    id: "key-takeaways",
    title: "Key Takeaways",
    type: "takeaways",
    items: asStringArray(hybridPage.key_takeaways),
  });

  pushSection(sections, {
    id: "steps",
    title: "Steps",
    type: "steps",
    items: asStepsArray(hybridPage.steps),
  });

  pushSection(sections, {
    id: "tools",
    title: "Tools",
    type: "tools",
    items: asToolsArray(hybridPage.tools_mentioned),
  });

  pushSection(sections, {
    id: "notes",
    title: "Important Notes",
    type: "constraints",
    items: asStringArray(hybridPage.constraints),
  });

  pushSection(sections, {
    id: "time-required",
    title: "Time Required",
    type: "time-required",
    minutes:
      typeof hybridPage.time_required_minutes === "number"
        ? hybridPage.time_required_minutes
        : null,
  });

  pushSection(sections, {
    id: "troubleshooting",
    title: "Troubleshooting",
    type: "troubleshooting",
    items: asTroubleshootingArray(hybridPage.troubleshooting),
  });

  pushSection(sections, {
    id: "checklist",
    title: "Checklist",
    type: "checklist",
    items: asStringArray(hybridPage.final_checklist),
  });

  pushSection(sections, {
    id: "faq",
    title: "FAQ",
    type: "faq",
    items: asFaqArray(hybridPage.faq),
  });

  return sections;
}

export function getHybridSections(hybridPage: HybridPage | null): HybridSection[] {
  const parsedSections = parseSectionsFromDb(hybridPage?.sections);

  if (parsedSections && parsedSections.length > 0) {
    return parsedSections;
  }

  return deriveSectionsFromLegacyHybridPage(hybridPage);
}

export function createVideoEditorDraft(params: {
  video: Pick<Video, "title" | "description" | "target_question">;
  hybridPage: HybridPage | null;
}): VideoEditorDraft {
  return {
    metadata: {
      title: params.video.title || "",
      description: params.video.description || "",
      targetQuestion: params.video.target_question || "",
      metaTitle: params.hybridPage?.meta_title || "",
      metaDescription: params.hybridPage?.meta_description || "",
    },
    sections: getHybridSections(params.hybridPage),
  };
}

export function normalizeVideoEditorDraft(draft: VideoEditorDraft): VideoEditorDraft {
  const normalized: VideoEditorDraft = {
    metadata: {
      title: draft.metadata.title.trim(),
      description: draft.metadata.description.trim(),
      targetQuestion: draft.metadata.targetQuestion.trim(),
      metaTitle: draft.metadata.metaTitle.trim(),
      metaDescription: draft.metadata.metaDescription.trim(),
    },
    sections: draft.sections.map(normalizeSection),
  };

  const parsed = videoEditorDraftSchema.safeParse(normalized);

  return parsed.success ? parsed.data : normalized;
}

export function sectionIsEmpty(section: HybridSection) {
  switch (section.type) {
    case "summary":
    case "introduction":
    case "audience":
    case "custom":
      return section.content.trim().length === 0;
    case "outcomes":
    case "takeaways":
    case "constraints":
    case "checklist":
      return section.items.length === 0;
    case "steps":
    case "tools":
    case "troubleshooting":
    case "faq":
      return section.items.length === 0;
    case "time-required":
      return section.minutes === null || section.minutes <= 0;
  }
}

export function validateVideoEditorDraft(draft: VideoEditorDraft) {
  const normalized = normalizeVideoEditorDraft(draft);
  const errors: string[] = [];
  const parsed = videoEditorDraftSchema.safeParse(normalized);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    for (const messages of Object.values(fieldErrors)) {
      for (const message of messages || []) {
        if (message) {
          errors.push(message);
        }
      }
    }
  }

  if (!normalized.metadata.title) {
    errors.push("Title is required.");
  }

  if (!normalized.metadata.targetQuestion) {
    errors.push("Target question is required.");
  }

  if (normalized.sections.length === 0) {
    errors.push("Add at least one section before saving.");
  }

  const seenIds = new Set<string>();

  for (const section of normalized.sections) {
    if (seenIds.has(section.id)) {
      errors.push(`Section id "${section.id}" is duplicated.`);
    }
    seenIds.add(section.id);

    if (!section.title.trim()) {
      errors.push("Each section needs a title.");
      continue;
    }

    if (sectionIsEmpty(section)) {
      errors.push(`"${section.title}" cannot be empty.`);
    }
  }

  return {
    draft: normalized,
    errors,
  };
}

export function getSummaryFromSections(sections: HybridSection[]): string | null {
  const summarySection = sections.find((section) => section.type === "summary");

  if (summarySection?.type === "summary") {
    const firstLine = summarySection.content
      .split("\n")
      .map((line: string) => line.trim())
      .find(Boolean);

    if (firstLine) return firstLine;
  }

  for (const section of sections) {
    const plainText = sectionToPlainText(section)
      .split("\n")
      .map((line: string) => line.trim())
      .find(Boolean);

    if (plainText) {
      return plainText;
    }
  }

  return null;
}

export function getSectionAnchorId(sectionId: string) {
  const sanitized = sectionId
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return sanitized ? `section-${sanitized}` : "section";
}

export function sectionToPlainText(section: HybridSection) {
  switch (section.type) {
    case "summary":
    case "introduction":
    case "audience":
    case "custom":
      return section.content.trim();
    case "outcomes":
    case "takeaways":
    case "constraints":
    case "checklist":
      return section.items.map((item) => `- ${item}`).join("\n");
    case "steps":
      return section.items
        .map((item, index) =>
          item.description
            ? `${index + 1}. ${item.title} - ${item.description}`
            : `${index + 1}. ${item.title}`,
        )
        .join("\n");
    case "tools":
      return section.items
        .map((item) =>
          item.url ? `- ${item.name} (${item.url})` : `- ${item.name}`,
        )
        .join("\n");
    case "troubleshooting":
      return section.items
        .map((item) => `- Problem: ${item.problem}\n  Fix: ${item.fix}`)
        .join("\n");
    case "faq":
      return section.items
        .map((item) => `- Q: ${item.question}\n  A: ${item.answer}`)
        .join("\n");
    case "time-required":
      return section.minutes ? `About ${section.minutes} minutes` : "";
  }
}

export function getSectionExcerpt(section: HybridSection) {
  const plainText = sectionToPlainText(section).replace(/\s+/g, " ").trim();

  if (!plainText) {
    return "Empty section";
  }

  if (plainText.length <= 140) {
    return plainText;
  }

  return `${plainText.slice(0, 137)}...`;
}

export function getFaqItemsFromSections(sections: HybridSection[]) {
  return sections
    .filter((section): section is HybridFaqSection => section.type === "faq")
    .flatMap((section) => section.items)
    .filter((item) => item.question && item.answer);
}

export function getHowToStepsFromSections(sections: HybridSection[]) {
  return sections
    .filter((section) => section.type === "steps")
    .flatMap((section) => section.items)
    .filter((item) => item.title || item.description);
}

export function getToolsFromSections(sections: HybridSection[]) {
  return sections
    .filter((section): section is HybridToolsSection => section.type === "tools")
    .flatMap((section) => section.items)
    .filter((item) => item.name);
}

export function getTimeRequiredFromSections(sections: HybridSection[]) {
  const timeSection = sections.find((section) => section.type === "time-required");

  return timeSection?.minutes ?? null;
}

export function getChangedTargetIds(
  currentDraft: VideoEditorDraft,
  nextDraft: VideoEditorDraft,
) {
  const current = normalizeVideoEditorDraft(currentDraft);
  const next = normalizeVideoEditorDraft(nextDraft);
  const changed = new Set<string>();

  if (JSON.stringify(current.metadata) !== JSON.stringify(next.metadata)) {
    changed.add(CORE_METADATA_TARGET_ID);
  }

  const currentOrder = current.sections.map((section) => section.id);
  const nextOrder = next.sections.map((section) => section.id);

  if (JSON.stringify(currentOrder) !== JSON.stringify(nextOrder)) {
    for (const id of currentOrder) changed.add(id);
    for (const id of nextOrder) changed.add(id);
  }

  const currentMap = new Map(current.sections.map((section) => [section.id, section]));
  const nextMap = new Map(next.sections.map((section) => [section.id, section]));
  const ids = new Set([...currentMap.keys(), ...nextMap.keys()]);

  for (const id of ids) {
    if (JSON.stringify(currentMap.get(id)) !== JSON.stringify(nextMap.get(id))) {
      changed.add(id);
    }
  }

  return Array.from(changed);
}

export function reconcileAiDraft(params: {
  currentDraft: VideoEditorDraft;
  proposedDraft: VideoEditorDraft;
  selectedTargetIds: string[];
  allowStructuralChanges: boolean;
}) {
  const current = normalizeVideoEditorDraft(params.currentDraft);
  const proposal = normalizeVideoEditorDraft(params.proposedDraft);
  const selected = new Set(params.selectedTargetIds);
  const selectedSectionIds = params.selectedTargetIds.filter(
    (targetId) => targetId !== CORE_METADATA_TARGET_ID,
  );
  const selectedSectionSet = new Set(selectedSectionIds);

  const metadata = selected.has(CORE_METADATA_TARGET_ID)
    ? proposal.metadata
    : current.metadata;

  let sections = current.sections;

  if (selectedSectionSet.size > 0) {
    if (!params.allowStructuralChanges) {
      const proposalMap = new Map(
        proposal.sections.map((section) => [section.id, section]),
      );

      sections = current.sections.map((section) =>
        selectedSectionSet.has(section.id) && proposalMap.has(section.id)
          ? proposalMap.get(section.id)!
          : section,
      );
    } else {
      const currentIds = new Set(current.sections.map((section) => section.id));
      const targetedProposalSections = proposal.sections.filter(
        (section) =>
          selectedSectionSet.has(section.id) || !currentIds.has(section.id),
      );
      const firstSelectedIndex = current.sections.findIndex((section) =>
        selectedSectionSet.has(section.id),
      );

      const nextSections: HybridSection[] = [];
      let insertedTargetGroup = false;

      for (let index = 0; index < current.sections.length; index += 1) {
        const section = current.sections[index];

        if (index === firstSelectedIndex && !insertedTargetGroup) {
          nextSections.push(...targetedProposalSections);
          insertedTargetGroup = true;
        }

        if (selectedSectionSet.has(section.id)) {
          continue;
        }

        nextSections.push(section);
      }

      if (!insertedTargetGroup) {
        nextSections.push(...targetedProposalSections);
      }

      sections = nextSections;
    }
  }

  return normalizeVideoEditorDraft({
    metadata,
    sections,
  });
}

export function mergeAcceptedAiTargets(params: {
  currentDraft: VideoEditorDraft;
  proposedDraft: VideoEditorDraft;
  acceptedTargetIds: string[];
}) {
  const current = normalizeVideoEditorDraft(params.currentDraft);
  const proposed = normalizeVideoEditorDraft(params.proposedDraft);
  const accepted = new Set(params.acceptedTargetIds);
  const nextMetadata = accepted.has(CORE_METADATA_TARGET_ID)
    ? proposed.metadata
    : current.metadata;

  const currentMap = new Map(current.sections.map((section) => [section.id, section]));
  const nextSections: HybridSection[] = [];
  const seen = new Set<string>();

  for (const section of proposed.sections) {
    if (accepted.has(section.id)) {
      nextSections.push(section);
      seen.add(section.id);
      continue;
    }

    const currentSection = currentMap.get(section.id);
    if (currentSection) {
      nextSections.push(currentSection);
      seen.add(section.id);
    }
  }

  for (const section of current.sections) {
    if (seen.has(section.id)) {
      continue;
    }

    if (accepted.has(section.id)) {
      continue;
    }

    nextSections.push(section);
  }

  return normalizeVideoEditorDraft({
    metadata: nextMetadata,
    sections: nextSections,
  });
}

export function buildHybridPagePatchFromDraftMetadata(
  metadata: VideoEditorMetadata,
) {
  return {
    meta_title: metadata.metaTitle || null,
    meta_description: metadata.metaDescription || null,
  };
}
