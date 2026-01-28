import { generateText, Output } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";

const model = openai("gpt-4o");

const hybridDraftSchema = z.object({
  target_question: z.string().min(10).max(140),
  introduction: z.string().min(40).max(900),
  key_takeaways: z.array(z.string().min(5)).min(3).max(8),
  steps: z
    .array(
      z.object({
        title: z.string().min(4).max(80),
        description: z.string().min(10).max(200),
      }),
    )
    .min(3)
    .max(10),
  tools_mentioned: z
    .array(
      z.object({
        name: z.string().min(2).max(80),
        url: z.string().max(300),
      }),
    )
    .max(10),
  constraints: z.array(z.string().min(3)).max(10),
  meta_title: z.string().min(10).max(70),
  meta_description: z.string().min(60).max(160),
});

const summarySchema = z.object({
  summary: z.string().min(50).max(1500),
});

const MAX_TRANSCRIPT_CHARS = 12000;

async function summarizeTranscript(input: {
  title: string;
  description: string | null;
  transcript: string;
}) {
  const prompt = `Summarize the following YouTube video transcript for content extraction.
Return a concise, factual summary that preserves key steps, tools, and constraints.
Keep it under 1200 characters.

Title: ${input.title}
Description: ${input.description || "N/A"}

Transcript:
${input.transcript}`;

  const { output } = await generateText({
    model,
    output: Output.object({ schema: summarySchema }),
    prompt,
  });

  return output.summary;
}

export async function generateHybridDraft(input: {
  title: string;
  description: string | null;
  transcript: string | null;
}) {
  let transcriptContext = input.transcript;

  if (transcriptContext && transcriptContext.length > MAX_TRANSCRIPT_CHARS) {
    transcriptContext = await summarizeTranscript({
      title: input.title,
      description: input.description,
      transcript: transcriptContext,
    });
  }

  const prompt = `You are generating a structured draft for a "Hybrid Page" based on a YouTube video.
The hybrid page is meant to answer a single, specific question.
Use the transcript when available; otherwise infer from title and description.

Output rules:
- target_question: a single natural-language question the video answers.
- introduction: 2-5 sentences; clearly state what viewers will learn.
- key_takeaways: 3-8 concise bullet points (no numbering).
  - steps: 3-10 steps, each with a short title and 1-2 sentences.
  - tools_mentioned: list only real tools/libraries/services that appear in the content. If no URL is known, set url to an empty string.
- constraints: include important limitations, caveats, prerequisites, or safety notes.
- meta_title: <= 70 chars, keyword-rich but natural.
- meta_description: 120-160 chars, natural and informative.

Title: ${input.title}
Description: ${input.description || "N/A"}
Transcript: ${transcriptContext || "Not available"}`;

  const { output } = await generateText({
    model,
    output: Output.object({ schema: hybridDraftSchema }),
    prompt,
  });

  return output;
}

export type HybridDraft = z.infer<typeof hybridDraftSchema>;
