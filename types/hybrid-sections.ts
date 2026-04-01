import { z } from "zod";
import { transcriptCitationsSchema } from "@/types/transcript";
import { TONES } from "@/lib/tones";

export const hybridSectionSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(120),
  type: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  content: z.string().trim().min(1).max(20000),
  citations: transcriptCitationsSchema.optional(),
});

export const aiHybridSectionSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(120),
  type: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  content: z.string().trim().min(1).max(20000),
});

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

export const storedHybridSectionsSchema = withUniqueIds(
  z.array(hybridSectionSchema).max(50),
);

export const updatedHybridSectionsSchema = withUniqueIds(
  z.array(hybridSectionSchema).min(1).max(50),
);

export const aiUpdatedHybridSectionsSchema = withUniqueIds(
  z.array(aiHybridSectionSchema).min(1).max(50),
);

export const aiHybridUpdateRequestSchema = z.object({
  videoId: z.string().uuid(),
  userPrompt: z.string().trim().min(4).max(4000),
  currentSections: storedHybridSectionsSchema.optional(),
  tone: z.enum(TONES).optional(),
});

export const aiHybridUpdateResponseSchema = z.object({
  updatedSections: updatedHybridSectionsSchema,
  summary: z.string().trim().min(4).max(2000),
});

export const aiHybridModelOutputSchema = z.object({
  updatedSections: aiUpdatedHybridSectionsSchema,
  summary: z.string().trim().min(4).max(2000),
});

export type HybridSection = z.infer<typeof hybridSectionSchema>;
export type AIHybridSection = z.infer<typeof aiHybridSectionSchema>;
export type StoredHybridSections = z.infer<typeof storedHybridSectionsSchema>;
export type AIHybridUpdateRequest = z.infer<typeof aiHybridUpdateRequestSchema>;
export type AIHybridUpdateResponse = z.infer<typeof aiHybridUpdateResponseSchema>;
export type AIHybridModelOutput = z.infer<typeof aiHybridModelOutputSchema>;
