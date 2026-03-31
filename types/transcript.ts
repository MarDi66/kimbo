import { z } from "zod";

export const transcriptSegmentSchema = z.object({
  start_seconds: z.number().min(0),
  end_seconds: z.number().min(0),
  text: z.string().trim().min(1).max(2000),
});

export const transcriptSegmentsSchema = z.array(transcriptSegmentSchema).max(20000);

export const transcriptCitationSchema = z.object({
  anchor_id: z.string().trim().min(1).max(120),
  start_seconds: z.number().min(0),
  end_seconds: z.number().min(0),
  label: z.string().trim().min(1).max(120),
  excerpt: z.string().trim().min(1).max(320),
  chapter_title: z.string().trim().min(1).max(160).nullable().optional(),
});

export const transcriptCitationsSchema = z.array(transcriptCitationSchema).max(3);

export type TranscriptSegment = z.infer<typeof transcriptSegmentSchema>;
export type TranscriptSegments = z.infer<typeof transcriptSegmentsSchema>;
export type TranscriptCitation = z.infer<typeof transcriptCitationSchema>;
export type TranscriptCitations = z.infer<typeof transcriptCitationsSchema>;
