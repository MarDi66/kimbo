import { generateText, Output, type LanguageModelUsage } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { TONE_PROMPTS, DEFAULT_TONE, type Tone } from "@/lib/tones";

const model = openai("gpt-4o");

const hybridDraftSchema = z.object({
  target_question: z.string().min(10).max(140),
  summary: z.string().min(40).max(600),
  introduction: z.string().min(40).max(900),
  who_its_for: z.string().min(3).max(60),
  key_outcomes: z.array(z.string().min(5)).min(3).max(8),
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
  time_required_minutes: z.number().int().min(1).max(600).nullable(),
  troubleshooting: z
    .array(
      z.object({
        problem: z.string().min(5).max(120),
        fix: z.string().min(5).max(200),
      }),
    )
    .min(3)
    .max(8),
  final_checklist: z.array(z.string().min(5)).min(4).max(12),
  faq: z
    .array(
      z.object({
        question: z.string().min(8).max(120),
        answer: z.string().min(8).max(220),
      }),
    )
    .min(5)
    .max(12),
  meta_title: z.string().min(10).max(70),
  meta_description: z.string().min(60).max(160),
});

const summarySchema = z.object({
  summary: z.string().min(50).max(1500),
});

export const MAX_TRANSCRIPT_CHARS = 12000;

function sumTokenValue(...values: Array<number | undefined>): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function mergeUsage(
  first: LanguageModelUsage,
  second: LanguageModelUsage,
): LanguageModelUsage {
  return {
    inputTokens: sumTokenValue(first.inputTokens, second.inputTokens),
    inputTokenDetails: {
      noCacheTokens: sumTokenValue(
        first.inputTokenDetails.noCacheTokens,
        second.inputTokenDetails.noCacheTokens,
      ),
      cacheReadTokens: sumTokenValue(
        first.inputTokenDetails.cacheReadTokens,
        second.inputTokenDetails.cacheReadTokens,
      ),
      cacheWriteTokens: sumTokenValue(
        first.inputTokenDetails.cacheWriteTokens,
        second.inputTokenDetails.cacheWriteTokens,
      ),
    },
    outputTokens: sumTokenValue(first.outputTokens, second.outputTokens),
    outputTokenDetails: {
      textTokens: sumTokenValue(
        first.outputTokenDetails.textTokens,
        second.outputTokenDetails.textTokens,
      ),
      reasoningTokens: sumTokenValue(
        first.outputTokenDetails.reasoningTokens,
        second.outputTokenDetails.reasoningTokens,
      ),
    },
    totalTokens: sumTokenValue(first.totalTokens, second.totalTokens),
    raw: second.raw ?? first.raw,
  };
}

async function summarizeTranscript(input: {
  title: string;
  description: string | null;
  transcript: string;
  userDescription?: string | null;
}) {
  const prompt = `Summarize the following YouTube video transcript for content extraction.
Return a concise, factual summary that preserves key steps, tools, and constraints.
Keep it under 1200 characters.

Title: ${input.title}
Description: ${input.description || "N/A"}
User-provided description: ${input.userDescription || "N/A"}

Transcript:
${input.transcript}`;

  const { output, totalUsage } = await generateText({
    model,
    output: Output.object({ schema: summarySchema }),
    prompt,
  });

  return {
    summary: output.summary,
    usage: totalUsage,
  };
}

export async function generateHybridDraft(input: {
  title: string;
  description: string | null;
  transcript: string | null;
  userDescription?: string | null;
  tone?: Tone | null;
}) {
  let transcriptContext = input.transcript;
  let accumulatedUsage: LanguageModelUsage | null = null;

  if (transcriptContext && transcriptContext.length > MAX_TRANSCRIPT_CHARS) {
    const summary = await summarizeTranscript({
      title: input.title,
      description: input.description,
      transcript: transcriptContext,
      userDescription: input.userDescription,
    });
    transcriptContext = summary.summary;
    accumulatedUsage = summary.usage;
  }

  const toneInstruction = TONE_PROMPTS[input.tone ?? DEFAULT_TONE];

  const prompt = `You are generating a structured draft for a "Hybrid Page" based on a YouTube video.
The hybrid page is meant to answer a single, specific question.
Use the transcript when available; otherwise infer from title, description, and the user-provided description.

Tone: ${toneInstruction}

Output rules:
- target_question: a single natural-language question the video answers.
- summary: 2-4 sentences, concrete and factual.
- introduction: 2-5 sentences; clearly state what viewers will learn.
- who_its_for: "Beginner", "Intermediate", "Advanced", or a short role/audience.
- key_outcomes: 3-8 bullet points starting with action verbs.
- key_takeaways: 3-8 concise bullet points (no numbering).
  - steps: 3-10 steps, each with a short title and 1-2 sentences.
  - tools_mentioned: list only real tools/libraries/services that appear in the content. If no URL is known, set url to an empty string.
- constraints: include important limitations, caveats, prerequisites, or safety notes.
- time_required_minutes: integer minutes or null if unclear.
- troubleshooting: 3-8 items with {problem, fix}.
- final_checklist: 4-12 concise checklist items.
- faq: 5-12 realistic questions with short, concrete answers.
- meta_title: <= 70 chars, keyword-rich but natural.
- meta_description: 120-160 chars, natural and informative.

Title: ${input.title}
Description: ${input.description || "N/A"}
User-provided description: ${input.userDescription || "N/A"}
Transcript: ${transcriptContext || "Not available"}`;

  const { output, totalUsage } = await generateText({
    model,
    output: Output.object({ schema: hybridDraftSchema }),
    prompt,
  });

  return {
    draft: output,
    totalUsage: accumulatedUsage
      ? mergeUsage(accumulatedUsage, totalUsage)
      : totalUsage,
  };
}

export type HybridDraft = z.infer<typeof hybridDraftSchema>;
