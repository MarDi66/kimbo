import type { HybridPage } from "@/types/database";
import {
  storedHybridSectionsSchema,
  type HybridSection,
} from "@/types/hybrid-sections";

type HybridSectionSource = {
  summary?: string | null;
  introduction?: string | null;
  who_its_for?: string | null;
  key_takeaways?: unknown;
  key_outcomes?: unknown;
  steps?: unknown;
  tools_mentioned?: unknown;
  constraints?: unknown;
  time_required_minutes?: number | null;
  troubleshooting?: unknown;
  final_checklist?: unknown;
  faq?: unknown;
};

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function asStepsArray(
  value: unknown,
): { title: string; description: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      title: typeof item?.title === "string" ? item.title.trim() : "",
      description:
        typeof item?.description === "string" ? item.description.trim() : "",
    }))
    .filter((item) => item.title || item.description);
}

function asToolsArray(value: unknown): { name: string; url?: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      name: typeof item?.name === "string" ? item.name.trim() : "",
      url: typeof item?.url === "string" ? item.url.trim() : undefined,
    }))
    .filter((item) => item.name);
}

function asTroubleshootingArray(
  value: unknown,
): { problem: string; fix: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      problem: typeof item?.problem === "string" ? item.problem.trim() : "",
      fix: typeof item?.fix === "string" ? item.fix.trim() : "",
    }))
    .filter((item) => item.problem || item.fix);
}

function asFaqArray(value: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => ({
      question: typeof item?.question === "string" ? item.question.trim() : "",
      answer: typeof item?.answer === "string" ? item.answer.trim() : "",
    }))
    .filter((item) => item.question || item.answer);
}

function toBulletList(items: string[]) {
  return items.map((item) => `- ${item}`).join("\n");
}

function toStepsContent(steps: { title: string; description: string }[]) {
  return steps
    .map((step, index) => {
      if (step.title && step.description) {
        return `${index + 1}. ${step.title} - ${step.description}`;
      }
      return `${index + 1}. ${step.title || step.description}`;
    })
    .join("\n");
}

function toToolsContent(tools: { name: string; url?: string }[]) {
  return tools
    .map((tool) => (tool.url ? `- ${tool.name} (${tool.url})` : `- ${tool.name}`))
    .join("\n");
}

function toTroubleshootingContent(items: { problem: string; fix: string }[]) {
  return items
    .map((item) => `- Problem: ${item.problem}\n  Fix: ${item.fix}`)
    .join("\n");
}

function toFaqContent(items: { question: string; answer: string }[]) {
  return items
    .map((item) => `- Q: ${item.question}\n  A: ${item.answer}`)
    .join("\n");
}

function addSection(
  sections: HybridSection[],
  section: Omit<HybridSection, "id"> & { id?: string },
) {
  const content = section.content.trim();
  if (!content) {
    return;
  }

  const id =
    section.id ||
    section.type
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") ||
    `section-${sections.length + 1}`;

  sections.push({
    id,
    title: section.title.trim(),
    type: section.type.trim(),
    content,
  });
}

export function parseSectionsFromDb(value: unknown): HybridSection[] | null {
  const parsed = storedHybridSectionsSchema.safeParse(value);

  if (!parsed.success) {
    return null;
  }

  return parsed.data;
}

export function deriveSectionsFromLegacyHybridPage(
  hybridPage: HybridPage | null,
): HybridSection[] {
  if (!hybridPage) {
    return [];
  }

  return buildHybridSectionsFromSource(hybridPage);
}

export function buildHybridSectionsFromSource(
  source: HybridSectionSource,
): HybridSection[] {
  const keyTakeaways = asStringArray(source.key_takeaways);
  const keyOutcomes = asStringArray(source.key_outcomes);
  const steps = asStepsArray(source.steps);
  const toolsMentioned = asToolsArray(source.tools_mentioned);
  const constraints = asStringArray(source.constraints);
  const troubleshooting = asTroubleshootingArray(source.troubleshooting);
  const finalChecklist = asStringArray(source.final_checklist);
  const faq = asFaqArray(source.faq);

  const sections: HybridSection[] = [];

  addSection(sections, {
    id: "summary",
    title: "Summary",
    type: "summary",
    content: source.summary || "",
  });

  addSection(sections, {
    id: "introduction",
    title: "Introduction",
    type: "notes",
    content: source.introduction || "",
  });

  addSection(sections, {
    id: "who-its-for",
    title: "Who It's For",
    type: "notes",
    content: source.who_its_for || "",
  });

  addSection(sections, {
    id: "key-outcomes",
    title: "Key Outcomes",
    type: "summary",
    content: keyOutcomes.length > 0 ? toBulletList(keyOutcomes) : "",
  });

  addSection(sections, {
    id: "key-takeaways",
    title: "Key Takeaways",
    type: "summary",
    content: keyTakeaways.length > 0 ? toBulletList(keyTakeaways) : "",
  });

  addSection(sections, {
    id: "steps",
    title: "Steps",
    type: "steps",
    content: steps.length > 0 ? toStepsContent(steps) : "",
  });

  addSection(sections, {
    id: "tools",
    title: "Tools",
    type: "tools",
    content: toolsMentioned.length > 0 ? toToolsContent(toolsMentioned) : "",
  });

  addSection(sections, {
    id: "notes",
    title: "Important Notes",
    type: "notes",
    content: constraints.length > 0 ? toBulletList(constraints) : "",
  });

  addSection(sections, {
    id: "time-required",
    title: "Time Required",
    type: "summary",
    content: source.time_required_minutes
      ? `About ${source.time_required_minutes} minutes`
      : "",
  });

  addSection(sections, {
    id: "troubleshooting",
    title: "Troubleshooting",
    type: "faq",
    content:
      troubleshooting.length > 0 ? toTroubleshootingContent(troubleshooting) : "",
  });

  addSection(sections, {
    id: "checklist",
    title: "Checklist",
    type: "steps",
    content: finalChecklist.length > 0 ? toBulletList(finalChecklist) : "",
  });

  addSection(sections, {
    id: "faq",
    title: "FAQ",
    type: "faq",
    content: faq.length > 0 ? toFaqContent(faq) : "",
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

export function getSummaryFromSections(sections: HybridSection[]): string | null {
  const summarySection = sections.find(
    (section) => section.type === "summary" || section.id === "summary",
  );

  const content = summarySection?.content || sections[0]?.content || "";
  const firstLine = content
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);

  return firstLine || null;
}

export function getSectionAnchorId(sectionId: string) {
  const sanitized = sectionId
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return sanitized ? `section-${sanitized}` : "section";
}
