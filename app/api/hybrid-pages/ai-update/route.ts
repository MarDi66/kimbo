import { NextResponse } from "next/server";
import { generateText, Output, type LanguageModelUsage } from "ai";
import { openai } from "@ai-sdk/openai";
import { createClient } from "@/lib/supabase/server";
import { addAiTokenUsage, consumeAiQuota } from "@/lib/billing/ai-usage";
import {
  CORE_METADATA_TARGET_ID,
  aiHybridUpdateRequestSchema,
  aiHybridUpdateResponseSchema,
} from "@/types/hybrid-sections";
import {
  getChangedTargetIds,
  getSectionExcerpt,
  normalizeVideoEditorDraft,
  reconcileAiDraft,
} from "@/lib/hybrid-sections";
import type { Video } from "@/types/database";

export const runtime = "nodejs";

const model = openai("gpt-4o");
const MAX_TRANSCRIPT_CONTEXT_CHARS = 12000;
const aiModelUpdateResponseSchema = aiHybridUpdateResponseSchema.omit({
  changedTargetIds: true,
});

function truncateTranscript(transcript: string | null) {
  if (!transcript) {
    return "No transcript available.";
  }

  if (transcript.length <= MAX_TRANSCRIPT_CONTEXT_CHARS) {
    return transcript;
  }

  return `${transcript.slice(0, MAX_TRANSCRIPT_CONTEXT_CHARS)}\n\n[Transcript truncated for context length]`;
}

function describeSelectedTargets(
  targetIds: string[],
  draft: ReturnType<typeof normalizeVideoEditorDraft>,
) {
  return targetIds.map((targetId) => {
    if (targetId === CORE_METADATA_TARGET_ID) {
      return `${CORE_METADATA_TARGET_ID}: title, description, targetQuestion, metaTitle, metaDescription`;
    }

    const section = draft.sections.find((item) => item.id === targetId);

    if (!section) {
      return `${targetId}: unknown target`;
    }

    return `${section.id}: ${section.title} [${section.type}] - ${getSectionExcerpt(section)}`;
  });
}

function buildPrompt(params: {
  currentDraft: ReturnType<typeof normalizeVideoEditorDraft>;
  intent: string;
  instruction: string;
  selectedTargetIds: string[];
  transcript: string;
}) {
  return [
    "You are editing a hybrid video page for AI-discoverability.",
    "Return ONLY JSON matching the required schema.",
    "Be factual, specific, and compact.",
    "Do not invent transcript details that are not present in the supplied context.",
    "Do not add transcript or captions sections.",
    "Preserve ids for existing sections whenever they remain in the draft.",
    "Metadata may only change if core-metadata is selected.",
    "Non-selected targets will be reset by the server, so focus only on the selected targets.",
    "",
    `Intent: ${params.intent}`,
    `Instruction: ${params.instruction || "No extra instruction provided."}`,
    "",
    "Selected targets:",
    ...describeSelectedTargets(params.selectedTargetIds, params.currentDraft).map(
      (target) => `- ${target}`,
    ),
    "",
    `Current draft JSON:\n${JSON.stringify(params.currentDraft, null, 2)}`,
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

  const body = await request.json().catch(() => null);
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

  const {
    videoId,
    currentDraft,
    selectedTargetIds,
    intent,
    instruction,
    allowStructuralChanges,
  } = parsedInput.data;

  const { data: video, error: videoError } = await supabase
    .from("videos")
    .select("id, user_id, transcript")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .maybeSingle<Pick<Video, "id" | "user_id" | "transcript">>();

  if (videoError) {
    console.error("Failed to load video for AI update:", videoError);
    return NextResponse.json({ error: "Failed to load video" }, { status: 500 });
  }

  if (!video) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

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

  const normalizedDraft = normalizeVideoEditorDraft(currentDraft);
  const prompt = buildPrompt({
    currentDraft: normalizedDraft,
    intent,
    instruction,
    selectedTargetIds,
    transcript: truncateTranscript(video.transcript),
  });

  let aiOutput: unknown;
  let totalUsage: LanguageModelUsage | undefined;

  try {
    const result = await generateText({
      model,
      output: Output.object({ schema: aiModelUpdateResponseSchema }),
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

  const parsedOutput = aiModelUpdateResponseSchema.safeParse(aiOutput);

  if (!parsedOutput.success) {
    console.error("AI response failed validation:", parsedOutput.error);
    return NextResponse.json(
      { error: "AI returned an invalid response format" },
      { status: 502 },
    );
  }

  const reconciledDraft = reconcileAiDraft({
    currentDraft: normalizedDraft,
    proposedDraft: parsedOutput.data.proposedDraft,
    selectedTargetIds,
    allowStructuralChanges,
  });
  const changedTargetIds = getChangedTargetIds(normalizedDraft, reconciledDraft);
  const warnings = [...parsedOutput.data.warnings];

  if (changedTargetIds.length === 0) {
    warnings.push("AI did not propose any changes.");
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

  return NextResponse.json({
    proposedDraft: reconciledDraft,
    changedTargetIds,
    summary: parsedOutput.data.summary,
    warnings,
  });
}
