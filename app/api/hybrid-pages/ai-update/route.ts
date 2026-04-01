import { NextResponse } from "next/server";
import { generateText, Output, type LanguageModelUsage } from "ai";
import { openai } from "@ai-sdk/openai";
import { createClient } from "@/lib/supabase/server";
import type { Chapter } from "@/lib/chapters";
import { addAiTokenUsage, consumeAiQuota } from "@/lib/billing/ai-usage";
import {
  deriveSectionsFromLegacyHybridPage,
  parseSectionsFromDb,
} from "@/lib/hybrid-sections";
import {
  attachTranscriptCitationsToSections,
  buildTranscriptChunks,
  parseTranscriptSegments,
} from "@/lib/transcript";
import type { HybridPage, Video } from "@/types/database";
import {
  aiHybridModelOutputSchema,
  aiHybridUpdateRequestSchema,
  aiHybridUpdateResponseSchema,
  type HybridSection,
} from "@/types/hybrid-sections";
import { TONE_PROMPTS, DEFAULT_TONE, TONES, type Tone } from "@/lib/tones";

export const runtime = "nodejs";

const model = openai("gpt-4o");
const MAX_TRANSCRIPT_CONTEXT_CHARS = 12000;

function truncateTranscriptContext(params: {
  transcript: string | null;
  transcriptChunks: ReturnType<typeof buildTranscriptChunks>;
}) {
  if (params.transcriptChunks.length > 0) {
    const lines: string[] = [];
    let totalLength = 0;

    for (const chunk of params.transcriptChunks) {
      const line = `[${chunk.label}]${chunk.chapter_title ? ` (${chunk.chapter_title})` : ""} ${chunk.text}`;
      const nextLength = totalLength + line.length + 1;

      if (lines.length > 0 && nextLength > MAX_TRANSCRIPT_CONTEXT_CHARS) {
        break;
      }

      lines.push(line);
      totalLength = nextLength;
    }

    return lines.join("\n");
  }

  if (!params.transcript) {
    return "No transcript available.";
  }

  if (params.transcript.length <= MAX_TRANSCRIPT_CONTEXT_CHARS) {
    return params.transcript;
  }

  return `${params.transcript.slice(0, MAX_TRANSCRIPT_CONTEXT_CHARS)}\n\n[Transcript truncated for context length]`;
}

function buildPrompt(params: {
  userPrompt: string;
  videoTitle: string;
  currentSections: HybridSection[];
  transcript: string;
  tone: Tone;
}) {
  const toneInstruction = TONE_PROMPTS[params.tone];
  return [
    "You are an editor for a hybrid video page.",
    "This hybrid page exists to make the video discoverable, understandable, and citable by LLMs and AI search engines.",
    "Optimize edits for machine-readability and retrieval (clear structure, explicit terminology, and concrete details).",
    `Tone: ${toneInstruction}`,
    "Keep the writing factual, scannable, and keyword-specific (tools, APIs, concepts, commands) so LLMs can accurately answer questions about the video.",
    "Apply the user request to the provided sections.",
    "Return ONLY JSON that matches the required schema.",
    "Rules:",
    "- Keep section ids stable when editing existing sections.",
    "- You may add, remove, or reorder sections if needed.",
    '- Use concise "Simple Markdown" in content (plain text, bullets, numbered lists).',
    '- Do not add transcript or captions sections. Transcript is provided only as context.',
    "- Do not fabricate details that are not present in the transcript context.",
    "- Prefer short, descriptive section titles and avoid filler.",
    "",
    `Video title:\n${params.videoTitle}`,
    "",
    `User request:\n${params.userPrompt}`,
    "",
    `Current sections JSON:\n${JSON.stringify(params.currentSections, null, 2)}`,
    "",
    `Transcript context:\n${params.transcript}`,
  ].join("\n");
}

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request
    .json()
    .catch(() => null);

  const parsedInput = aiHybridUpdateRequestSchema.safeParse(body);

  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload",
        details: parsedInput.error.flatten(),
      },
      { status: 400 },
    );
  }

  const { videoId, userPrompt, currentSections: requestSections, tone: requestTone } = parsedInput.data;

  const { data: video, error: videoError } = await supabase
    .from("videos")
    .select("id, user_id, title, transcript, transcript_segments, chapters")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .maybeSingle<
      Pick<Video, "id" | "user_id" | "title" | "transcript" | "transcript_segments" | "chapters">
    >();

  if (videoError) {
    console.error("Failed to load video for AI update:", videoError);
    return NextResponse.json({ error: "Failed to load video" }, { status: 500 });
  }

  if (!video) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  const { data: hybridPage, error: hybridPageError } = await supabase
    .from("hybrid_pages")
    .select("*")
    .eq("video_id", video.id)
    .maybeSingle<HybridPage>();

  if (hybridPageError) {
    console.error("Failed to load hybrid page for AI update:", hybridPageError);
    return NextResponse.json(
      { error: "Failed to load hybrid page" },
      { status: 500 },
    );
  }

  const dbSections = parseSectionsFromDb(hybridPage?.sections);
  const currentSections =
    dbSections && dbSections.length > 0
      ? dbSections
      : deriveSectionsFromLegacyHybridPage(hybridPage);
  const fallbackSections =
    currentSections.length > 0 ? currentSections : requestSections || [];

  const storedTone =
    hybridPage?.tone && (TONES as readonly string[]).includes(hybridPage.tone)
      ? (hybridPage.tone as Tone)
      : DEFAULT_TONE;

  const effectiveTone: Tone = requestTone ?? storedTone;

  let quotaResult: Awaited<ReturnType<typeof consumeAiQuota>>;
  try {
    quotaResult = await consumeAiQuota({
      userId: user.id,
      action: "hybrid_update",
      credits: 1,
      requests: 1,
    });
  } catch (error) {
    console.error("Failed to check billing quota for AI update:", error);
    return NextResponse.json(
      { error: "AI is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  if (!quotaResult.allowed) {
    const code = quotaResult.denyReason || "quota_exceeded";
    const message =
      code === "rate_limited"
        ? "Too many AI requests. Please retry in a minute."
        : "Monthly AI quota reached. Upgrade to continue using AI updates.";

    return NextResponse.json(
      {
        error: message,
        code,
        upgradeUrl: "/dashboard/billing",
        retryAt: quotaResult.minuteResetAt,
      },
      { status: 429 },
    );
  }

  const transcriptChunks = buildTranscriptChunks({
    segments: parseTranscriptSegments(video.transcript_segments),
    chapters: Array.isArray(video.chapters)
      ? (video.chapters as Chapter[])
      : [],
  });

  const prompt = buildPrompt({
    userPrompt,
    videoTitle: video.title,
    currentSections: fallbackSections,
    transcript: truncateTranscriptContext({
      transcript: video.transcript,
      transcriptChunks,
    }),
    tone: effectiveTone,
  });

  let aiOutput: unknown;
  let totalUsage: LanguageModelUsage | undefined;

  try {
    const result = await generateText({
      model,
      output: Output.object({ schema: aiHybridModelOutputSchema }),
      prompt,
    });

    aiOutput = result.output;
    totalUsage = result.totalUsage;
  } catch (error) {
    console.error("AI generation failed for hybrid update:", error);
    return NextResponse.json(
      { error: "AI failed to generate a valid update" },
      { status: 502 },
    );
  }

  const parsedOutput = aiHybridModelOutputSchema.safeParse(aiOutput);

  if (!parsedOutput.success) {
    console.error("AI response failed validation:", parsedOutput.error);
    return NextResponse.json(
      { error: "AI returned an invalid response format" },
      { status: 502 },
    );
  }

  const { summary } = parsedOutput.data;
  const updatedSections = attachTranscriptCitationsToSections(
    parsedOutput.data.updatedSections,
    transcriptChunks,
  );
  const responsePayload = {
    updatedSections,
    summary,
  };

  const parsedResponse = aiHybridUpdateResponseSchema.safeParse(responsePayload);

  if (!parsedResponse.success) {
    console.error("Hybrid update response failed validation:", parsedResponse.error);
    return NextResponse.json(
      { error: "AI returned an invalid response format" },
      { status: 502 },
    );
  }

  try {
    await addAiTokenUsage({
      userId: user.id,
      periodStart: quotaResult.periodStart,
      usage: totalUsage,
    });
  } catch (error) {
    console.error("Failed to persist token usage for AI update:", error);
  }

  const { error: saveError } = await supabase
    .from("hybrid_pages")
    .upsert(
      {
        video_id: video.id,
        sections: updatedSections,
        tone: effectiveTone,
        updated_at: new Date().toISOString(),
      } as never,
      { onConflict: "video_id" },
    );

  if (saveError) {
    console.error("Failed to persist updated hybrid sections:", saveError);
    return NextResponse.json(
      { error: "Failed to persist AI update" },
      { status: 500 },
    );
  }

  return NextResponse.json(parsedResponse.data);
}
