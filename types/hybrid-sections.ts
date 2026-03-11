import { z } from "zod";

export const CORE_METADATA_TARGET_ID = "core-metadata";

export const aiIntentSchema = z.enum([
  "rewrite",
  "shorten",
  "expand",
  "simplify",
  "fix-accuracy",
  "add-missing-details",
]);

const sectionBaseSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(120),
});

const sectionTextSchema = z.string().max(20000);
const listItemSchema = z.string().max(500);
const linkSchema = z.string().trim().max(500);

export const hybridTextSectionSchema = sectionBaseSchema.extend({
  type: z.enum(["summary", "introduction", "audience", "custom"]),
  content: sectionTextSchema,
});

export const hybridListSectionSchema = sectionBaseSchema.extend({
  type: z.enum(["outcomes", "takeaways", "constraints", "checklist"]),
  items: z.array(listItemSchema).max(20),
});

export const hybridStepsSectionSchema = sectionBaseSchema.extend({
  type: z.literal("steps"),
  items: z
    .array(
      z.object({
        title: z.string().max(120),
        description: z.string().max(1000),
      }),
    )
    .max(20),
});

export const hybridToolsSectionSchema = sectionBaseSchema.extend({
  type: z.literal("tools"),
  items: z
    .array(
      z.object({
        name: z.string().max(160),
        url: linkSchema.optional(),
      }),
    )
    .max(20),
});

export const hybridTroubleshootingSectionSchema = sectionBaseSchema.extend({
  type: z.literal("troubleshooting"),
  items: z
    .array(
      z.object({
        problem: z.string().max(240),
        fix: z.string().max(1000),
      }),
    )
    .max(20),
});

export const hybridFaqSectionSchema = sectionBaseSchema.extend({
  type: z.literal("faq"),
  items: z
    .array(
      z.object({
        question: z.string().max(240),
        answer: z.string().max(1000),
      }),
    )
    .max(30),
});

export const hybridTimeRequiredSectionSchema = sectionBaseSchema.extend({
  type: z.literal("time-required"),
  minutes: z.number().int().min(0).max(600).nullable(),
});

export const hybridSectionSchema = z.discriminatedUnion("type", [
  hybridTextSectionSchema,
  hybridListSectionSchema,
  hybridStepsSectionSchema,
  hybridToolsSectionSchema,
  hybridTroubleshootingSectionSchema,
  hybridFaqSectionSchema,
  hybridTimeRequiredSectionSchema,
]);

function withUniqueIds<T extends z.ZodType<readonly unknown[]>>(schema: T) {
  return schema.refine((sections) => {
    const ids = new Set(
      sections
        .map((section) =>
          typeof section === "object" && section
            ? (section as { id?: unknown }).id
            : null,
        )
        .filter((id): id is string => typeof id === "string"),
    );

    return ids.size === sections.length;
  }, "Section ids must be unique");
}

export const hybridSectionsSchema = withUniqueIds(
  z.array(hybridSectionSchema).max(50),
);

export const videoEditorMetadataSchema = z.object({
  title: z.string().max(300),
  description: z.string().max(5000),
  targetQuestion: z.string().max(200),
  metaTitle: z.string().max(70),
  metaDescription: z.string().max(160),
});

export const videoEditorDraftSchema = z.object({
  metadata: videoEditorMetadataSchema,
  sections: hybridSectionsSchema,
});

export const aiHybridUpdateRequestSchema = z.object({
  videoId: z.string().uuid(),
  currentDraft: videoEditorDraftSchema,
  selectedTargetIds: z.array(z.string().trim().min(1).max(120)).min(1).max(50),
  intent: aiIntentSchema,
  instruction: z.string().trim().max(2000).default(""),
  allowStructuralChanges: z.boolean().default(false),
});

export const aiHybridUpdateResponseSchema = z.object({
  proposedDraft: videoEditorDraftSchema,
  changedTargetIds: z.array(z.string().trim().min(1).max(120)).max(100),
  summary: z.string().trim().min(4).max(2000),
  warnings: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
});

export type AIIntent = z.infer<typeof aiIntentSchema>;
export type HybridSection = z.infer<typeof hybridSectionSchema>;
export type HybridTextSection = z.infer<typeof hybridTextSectionSchema>;
export type HybridListSection = z.infer<typeof hybridListSectionSchema>;
export type HybridStepsSection = z.infer<typeof hybridStepsSectionSchema>;
export type HybridToolsSection = z.infer<typeof hybridToolsSectionSchema>;
export type HybridTroubleshootingSection = z.infer<
  typeof hybridTroubleshootingSectionSchema
>;
export type HybridFaqSection = z.infer<typeof hybridFaqSectionSchema>;
export type HybridTimeRequiredSection = z.infer<
  typeof hybridTimeRequiredSectionSchema
>;
export type VideoEditorMetadata = z.infer<typeof videoEditorMetadataSchema>;
export type VideoEditorDraft = z.infer<typeof videoEditorDraftSchema>;
export type AIHybridUpdateRequest = z.infer<typeof aiHybridUpdateRequestSchema>;
export type AIHybridUpdateResponse = z.infer<typeof aiHybridUpdateResponseSchema>;
