"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import { parseSrt, validateSrt } from "@/lib/srt-parser";
import { parseChaptersFromDescription } from "@/lib/chapters";
import {
  fetchYoutubeTranscript,
  fetchYoutubeVideoDetails,
  fetchYoutubeVideoDetailsPublic,
  fetchPublicYoutubeTranscript,
  isYoutubeReauthRequiredError,
  withYoutubeAuthRetry,
} from "@/lib/youtube";
import { extractYoutubeVideoId } from "@/lib/youtube-url";
import {
  generateHybridDraft,
  MAX_TRANSCRIPT_CHARS,
  type HybridDraft,
} from "@/lib/ai/generate-hybrid-draft";
import { addAiTokenUsage, consumeAiQuota } from "@/lib/billing/ai-usage";
import type { Video } from "@/types/database";
import {
  storedHybridSectionsSchema,
  type HybridSection,
} from "@/types/hybrid-sections";

export type ActionState = {
  error?: string;
  success?: boolean;
  message?: string;
};

// ============================================================================
// Video Actions
// ============================================================================

type CreateVideoResult = ActionState & {
  videoId?: string;
  existingVideoId?: string;
  warning?: string;
  warningCode?: "quota_exceeded" | "rate_limited" | "billing_unavailable";
};

async function ensureUniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  title: string,
) {
  const base = slugify(title) || "video";
  let candidate = base;

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const { data } = await supabase
      .from("videos")
      .select("id")
      .eq("user_id", userId)
      .eq("slug", candidate)
      .maybeSingle<{ id: string }>();

    if (!data) {
      return candidate;
    }

    candidate = `${base}-${attempt + 1}`;
  }

  throw new Error("Unable to generate unique slug");
}

function fallbackTargetQuestion(title: string) {
  if (!title.trim()) {
    return "What does this video teach?";
  }
  return `What does this video teach about ${title.trim()}?`;
}

function buildHybridInsertPayload(draft: HybridDraft | null) {
  if (!draft) {
    return {
      introduction: null,
      summary: null,
      who_its_for: null,
      key_takeaways: null,
      key_outcomes: null,
      steps: null,
      tools_mentioned: null,
      constraints: null,
      time_required_minutes: null,
      troubleshooting: null,
      final_checklist: null,
      faq: null,
      meta_title: null,
      meta_description: null,
    };
  }

  return {
    introduction: draft.introduction,
    summary: draft.summary,
    who_its_for: draft.who_its_for,
    key_takeaways: draft.key_takeaways,
    key_outcomes: draft.key_outcomes,
    steps: draft.steps,
    tools_mentioned: draft.tools_mentioned,
    constraints: draft.constraints,
    time_required_minutes: draft.time_required_minutes,
    troubleshooting: draft.troubleshooting,
    final_checklist: draft.final_checklist,
    faq: draft.faq,
    meta_title: draft.meta_title,
    meta_description: draft.meta_description,
  };
}

export async function createVideoFromYoutube(
  youtubeId: string,
  userDescription?: string | null,
): Promise<CreateVideoResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  if (!youtubeId) {
    return { error: "Missing YouTube video ID" };
  }

  const { data: existing } = await supabase
    .from("videos")
    .select("id")
    .eq("user_id", user.id)
    .eq("youtube_id", youtubeId)
    .maybeSingle<{ id: string }>();

  if (existing?.id) {
    return {
      error: "This YouTube video is already imported",
      existingVideoId: existing.id,
    };
  }

  let details: Awaited<ReturnType<typeof fetchYoutubeVideoDetails>>;
  try {
    details = await withYoutubeAuthRetry(user.id, (accessToken) =>
      fetchYoutubeVideoDetails(accessToken, youtubeId),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("not connected")) {
      return { error: "YouTube account not connected" };
    }
    if (isYoutubeReauthRequiredError(error)) {
      return { error: "YouTube authorization expired. Please reconnect your account." };
    }
    console.error("Failed to fetch YouTube details:", error);
    return { error: "Unable to read YouTube video details" };
  }

  const admin = createAdminClient();
  const { data: account } = await admin
    .from("youtube_accounts")
    .select("channel_id")
    .eq("user_id", user.id)
    .maybeSingle<{ channel_id: string | null }>();

  if (
    account?.channel_id &&
    details.channel_id &&
    account.channel_id !== details.channel_id
  ) {
    return { error: "This video is not from your channel" };
  }

  const captionsStatus = details.has_captions ? "available" : "unavailable";
  let transcript: string | null = null;

  if (details.has_captions) {
    try {
      transcript = await withYoutubeAuthRetry(user.id, (accessToken) =>
        fetchYoutubeTranscript(accessToken, youtubeId),
      );
    } catch (error) {
      console.error("Failed to fetch YouTube captions:", error);
    }
  }

  const normalizedUserDescription = userDescription?.trim() || null;
  let draft: HybridDraft | null = null;
  let warning: CreateVideoResult["warning"];
  let warningCode: CreateVideoResult["warningCode"];
  const requiredDraftCredits =
    transcript && transcript.length > MAX_TRANSCRIPT_CHARS ? 2 : 1;

  let quotaResult:
    | Awaited<ReturnType<typeof consumeAiQuota>>
    | null = null;

  try {
    quotaResult = await consumeAiQuota({
      userId: user.id,
      action: "hybrid_draft",
      credits: requiredDraftCredits,
      requests: requiredDraftCredits,
    });

    if (!quotaResult.allowed) {
      warningCode = quotaResult.denyReason || "quota_exceeded";
      warning =
        warningCode === "rate_limited"
          ? "AI is currently rate limited. Your video was imported without AI draft generation."
          : "You have reached your monthly AI credits. Your video was imported without AI draft generation.";
    } else {
      const generationResult = await generateHybridDraft({
        title: details.title,
        description: details.description || null,
        transcript,
        userDescription: normalizedUserDescription,
      });

      draft = generationResult.draft;

      await addAiTokenUsage({
        userId: user.id,
        periodStart: quotaResult.periodStart,
        usage: generationResult.totalUsage,
      });
    }
  } catch (error) {
    console.error("Hybrid draft generation/usage tracking failed:", error);
    warningCode = "billing_unavailable";
    warning =
      "AI is temporarily unavailable. Your video was imported without AI draft generation.";
  }

  const slug = await ensureUniqueSlug(supabase, user.id, details.title);
  const targetQuestion = draft?.target_question || fallbackTargetQuestion(details.title);
  const chapters = parseChaptersFromDescription(details.description || null);

  const insertPayload = {
    user_id: user.id,
    youtube_url: `https://www.youtube.com/watch?v=${youtubeId}`,
    youtube_id: youtubeId,
    video_provider: "youtube",
    title: details.title,
    slug,
    description: details.description || null,
    transcript,
    chapters: chapters.length > 0 ? chapters : null,
    thumbnail_url: details.thumbnail_url,
    published_at: details.published_at,
    duration_seconds: details.duration_seconds,
    target_question: targetQuestion,
    captions_status: captionsStatus,
    status: "draft",
  };

  let { data: video, error: insertError } = await supabase
    .from("videos")
    .insert(insertPayload as never)
    .select("id")
    .single<{ id: string }>();

  if (
    insertError &&
    insertError.code === "PGRST204" &&
    insertError.message?.includes("video_provider")
  ) {
    const fallbackPayload = {
      ...insertPayload,
      video_provider: undefined,
    };

    const retry = await supabase
      .from("videos")
      .insert(fallbackPayload as never)
      .select("id")
      .single<{ id: string }>();

    video = retry.data;
    insertError = retry.error;
  }

  if (insertError || !video) {
    console.error("Failed to create YouTube video record:", insertError);
    return { error: "Failed to create video" };
  }

  const hybridPayload = buildHybridInsertPayload(draft);
  const { error: hybridError } = await supabase.from("hybrid_pages").insert({
    video_id: video.id,
    ...hybridPayload,
  } as never);

  if (hybridError) {
    console.error("Failed to create hybrid page:", hybridError);
  }

  revalidatePath(`/dashboard/videos/${video.id}`);
  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: warning
      ? "Video created successfully (without AI draft)"
      : "Video created successfully",
    videoId: video.id,
    warning,
    warningCode,
  };
}

export async function createVideoFromUrl(
  url: string,
  userDescription?: string | null,
): Promise<CreateVideoResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const youtubeId = extractYoutubeVideoId(url);
  if (!youtubeId) {
    return { error: "Invalid YouTube URL. Please paste a valid YouTube video link." };
  }

  const { data: existing } = await supabase
    .from("videos")
    .select("id")
    .eq("user_id", user.id)
    .eq("youtube_id", youtubeId)
    .maybeSingle<{ id: string }>();

  if (existing?.id) {
    return {
      error: "This YouTube video is already imported",
      existingVideoId: existing.id,
    };
  }

  let details: Awaited<ReturnType<typeof fetchYoutubeVideoDetailsPublic>>;
  try {
    details = await fetchYoutubeVideoDetailsPublic(youtubeId);
  } catch (error) {
    console.error("Failed to fetch YouTube video details:", error);
    const message = error instanceof Error ? error.message : "";
    if (message.includes("not found")) {
      return { error: "Video not found. Make sure the video is public." };
    }
    return { error: "Unable to read YouTube video details. Please try again." };
  }

  let transcript: string | null = null;
  if (details.has_captions) {
    try {
      transcript = await fetchPublicYoutubeTranscript(youtubeId);
    } catch (error) {
      console.error("Failed to fetch public YouTube transcript:", error);
    }
  }

  const normalizedUserDescription = userDescription?.trim() || null;
  let draft: HybridDraft | null = null;
  let warning: CreateVideoResult["warning"];
  let warningCode: CreateVideoResult["warningCode"];
  const requiredDraftCredits =
    transcript && transcript.length > MAX_TRANSCRIPT_CHARS ? 2 : 1;

  let quotaResult:
    | Awaited<ReturnType<typeof consumeAiQuota>>
    | null = null;

  try {
    quotaResult = await consumeAiQuota({
      userId: user.id,
      action: "hybrid_draft",
      credits: requiredDraftCredits,
      requests: requiredDraftCredits,
    });

    if (!quotaResult.allowed) {
      warningCode = quotaResult.denyReason || "quota_exceeded";
      warning =
        warningCode === "rate_limited"
          ? "AI is currently rate limited. Your video was imported without AI draft generation."
          : "You have reached your monthly AI credits. Your video was imported without AI draft generation.";
    } else {
      const generationResult = await generateHybridDraft({
        title: details.title,
        description: details.description || null,
        transcript,
        userDescription: normalizedUserDescription,
      });

      draft = generationResult.draft;

      await addAiTokenUsage({
        userId: user.id,
        periodStart: quotaResult.periodStart,
        usage: generationResult.totalUsage,
      });
    }
  } catch (error) {
    console.error("Hybrid draft generation/usage tracking failed:", error);
    warningCode = "billing_unavailable";
    warning =
      "AI is temporarily unavailable. Your video was imported without AI draft generation.";
  }

  const slug = await ensureUniqueSlug(supabase, user.id, details.title);
  const targetQuestion = draft?.target_question || fallbackTargetQuestion(details.title);
  const chapters = parseChaptersFromDescription(details.description || null);
  const captionsStatus = transcript
    ? "available"
    : details.has_captions
      ? "available"
      : "unavailable";

  const insertPayload = {
    user_id: user.id,
    youtube_url: `https://www.youtube.com/watch?v=${youtubeId}`,
    youtube_id: youtubeId,
    video_provider: "youtube",
    title: details.title,
    slug,
    description: details.description || null,
    transcript,
    chapters: chapters.length > 0 ? chapters : null,
    thumbnail_url: details.thumbnail_url,
    published_at: details.published_at,
    duration_seconds: details.duration_seconds,
    target_question: targetQuestion,
    captions_status: captionsStatus,
    status: "draft",
  };

  let { data: video, error: insertError } = await supabase
    .from("videos")
    .insert(insertPayload as never)
    .select("id")
    .single<{ id: string }>();

  if (
    insertError &&
    insertError.code === "PGRST204" &&
    insertError.message?.includes("video_provider")
  ) {
    const fallbackPayload = {
      ...insertPayload,
      video_provider: undefined,
    };

    const retry = await supabase
      .from("videos")
      .insert(fallbackPayload as never)
      .select("id")
      .single<{ id: string }>();

    video = retry.data;
    insertError = retry.error;
  }

  if (insertError || !video) {
    console.error("Failed to create video record:", insertError);
    return { error: "Failed to create video" };
  }

  const hybridPayload = buildHybridInsertPayload(draft);
  const { error: hybridError } = await supabase.from("hybrid_pages").insert({
    video_id: video.id,
    ...hybridPayload,
  } as never);

  if (hybridError) {
    console.error("Failed to create hybrid page:", hybridError);
  }

  revalidatePath(`/dashboard/videos/${video.id}`);
  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: warning
      ? "Video created successfully (without AI draft)"
      : "Video created successfully",
    videoId: video.id,
    warning,
    warningCode,
  };
}

export async function uploadTranscript(
  videoId: string,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const file = formData.get("transcript_file") as File;

  if (!file || file.size === 0) {
    return { error: "Please select an SRT file" };
  }

  // Validate file type
  const validExtensions = [".srt", ".txt"];
  const fileName = file.name.toLowerCase();
  const hasValidExtension = validExtensions.some((ext) =>
    fileName.endsWith(ext),
  );

  if (!hasValidExtension) {
    return { error: "Please upload an SRT file (.srt or .txt)" };
  }

  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024;
  if (file.size > maxSize) {
    return { error: "File must be less than 5MB" };
  }

  // Read file content
  const content = await file.text();

  // Validate SRT format
  const validation = validateSrt(content);
  if (!validation.valid) {
    return { error: validation.error || "Invalid SRT file format" };
  }

  // Parse SRT to extract transcript text
  const parsed = parseSrt(content);

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id, duration_seconds")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single<Pick<Video, "id" | "duration_seconds">>();

  if (!video) {
    return { error: "Video not found" };
  }

  // Update video with transcript
  const { error } = await supabase
    .from("videos")
    .update({
      transcript: parsed.text,
      duration_seconds: video.duration_seconds || Math.round(parsed.duration),
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return {
    success: true,
    message: `Transcript uploaded successfully (${validation.entryCount} entries)`,
  };
}

export async function clearTranscript(videoId: string): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      transcript: null,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Transcript cleared" };
}

export async function updateVideo(
  videoId: string,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;

  if (!title) {
    return { error: "Title is required" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      title,
      slug: slugify(title),
      description: description || null,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
  revalidatePath("/dashboard/videos");

  return { success: true, message: "Video updated successfully" };
}

export async function updateVideoChapters(
  videoId: string,
  chapters: { start_seconds: number; title: string }[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single<Pick<Video, "id">>();

  if (!video) {
    return { error: "Video not found" };
  }

  const cleaned = chapters
    .map((chapter) => ({
      start_seconds: Math.max(0, Math.floor(chapter.start_seconds)),
      title: chapter.title.trim(),
    }))
    .filter((chapter) => chapter.title !== "");

  const deduped = new Map<number, { start_seconds: number; title: string }>();
  for (const chapter of cleaned) {
    if (!deduped.has(chapter.start_seconds)) {
      deduped.set(chapter.start_seconds, chapter);
    }
  }

  const normalized = Array.from(deduped.values()).sort(
    (a, b) => a.start_seconds - b.start_seconds,
  );

  const { error } = await supabase
    .from("videos")
    .update({
      chapters: normalized.length > 0 ? normalized : null,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
  revalidatePath(`/dashboard/videos`);

  return { success: true, message: "Chapters saved" };
}

export async function publishVideo(videoId: string): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single<Pick<Video, "id">>();

  if (!video) {
    return { error: "Video not found" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");

  return { success: true, message: "Video published successfully" };
}

export async function unpublishVideo(videoId: string): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      status: "draft",
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");

  return { success: true, message: "Video unpublished" };
}

export async function archiveVideo(videoId: string): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      status: "archived",
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);
  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");

  return { success: true, message: "Video archived" };
}

export async function deleteVideo(videoId: string): Promise<void> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Delete associated hybrid pages first (cascade should handle this, but being explicit)
  await supabase.from("hybrid_pages").delete().eq("video_id", videoId);

  // Delete the video
  await supabase
    .from("videos")
    .delete()
    .eq("id", videoId)
    .eq("user_id", user.id);

  revalidatePath("/dashboard/videos");
  revalidatePath("/dashboard");
  redirect("/dashboard/videos");
}

// ============================================================================
// Hybrid Page Actions
// ============================================================================

export async function updateHybridPageIntroduction(
  videoId: string,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const introduction = formData.get("introduction") as string;
  const metaTitle = formData.get("meta_title") as string;
  const metaDescription = formData.get("meta_description") as string;

  // Upsert hybrid page
  const { error } = await supabase.from("hybrid_pages").upsert(
    {
      video_id: videoId,
      introduction: introduction || null,
      meta_title: metaTitle || null,
      meta_description: metaDescription || null,
      updated_at: new Date().toISOString(),
    } as never,
    {
      onConflict: "video_id",
    },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Introduction saved" };
}

export async function updateHybridPageTakeaways(
  videoId: string,
  takeaways: string[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const filteredTakeaways = takeaways.filter((t) => t.trim() !== "");

  const { error } = await supabase.from("hybrid_pages").upsert(
    {
      video_id: videoId,
      key_takeaways: filteredTakeaways,
      updated_at: new Date().toISOString(),
    } as never,
    {
      onConflict: "video_id",
    },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Key takeaways saved" };
}

export async function updateHybridPageSteps(
  videoId: string,
  steps: { title: string; description: string }[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const filteredSteps = steps.filter(
    (s) => s.title.trim() !== "" || s.description.trim() !== "",
  );

  const { error } = await supabase.from("hybrid_pages").upsert(
    {
      video_id: videoId,
      steps: filteredSteps,
      updated_at: new Date().toISOString(),
    } as never,
    {
      onConflict: "video_id",
    },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Steps saved" };
}

export async function updateHybridPageTools(
  videoId: string,
  tools: { name: string; url?: string }[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const filteredTools = tools.filter((t) => t.name.trim() !== "");

  const { error } = await supabase.from("hybrid_pages").upsert(
    {
      video_id: videoId,
      tools_mentioned: filteredTools,
      updated_at: new Date().toISOString(),
    } as never,
    {
      onConflict: "video_id",
    },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Tools saved" };
}

export async function updateHybridPageConstraints(
  videoId: string,
  constraints: string[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const filteredConstraints = constraints.filter((c) => c.trim() !== "");

  const { error } = await supabase.from("hybrid_pages").upsert(
    {
      video_id: videoId,
      constraints: filteredConstraints,
      updated_at: new Date().toISOString(),
    } as never,
    {
      onConflict: "video_id",
    },
  );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Constraints saved" };
}

// ============================================================================
// Bulk Update Hybrid Page
// ============================================================================

export async function updateHybridPage(
  videoId: string,
  data: {
    introduction?: string;
    summary?: string;
    who_its_for?: string;
    meta_title?: string;
    meta_description?: string;
    key_takeaways?: string[];
    key_outcomes?: string[];
    steps?: { title: string; description: string }[];
    tools_mentioned?: { name: string; url?: string }[];
    constraints?: string[];
    time_required_minutes?: number | null;
    troubleshooting?: { problem: string; fix: string }[];
    final_checklist?: string[];
    faq?: { question: string; answer: string }[];
  },
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Verify video ownership
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const updateData: Record<string, unknown> = {
    video_id: videoId,
    updated_at: new Date().toISOString(),
  };

  if (data.introduction !== undefined) {
    updateData.introduction = data.introduction || null;
  }
  if (data.summary !== undefined) {
    updateData.summary = data.summary || null;
  }
  if (data.who_its_for !== undefined) {
    updateData.who_its_for = data.who_its_for || null;
  }
  if (data.meta_title !== undefined) {
    updateData.meta_title = data.meta_title || null;
  }
  if (data.meta_description !== undefined) {
    updateData.meta_description = data.meta_description || null;
  }
  if (data.key_takeaways !== undefined) {
    updateData.key_takeaways = data.key_takeaways.filter(
      (t) => t.trim() !== "",
    );
  }
  if (data.key_outcomes !== undefined) {
    updateData.key_outcomes = data.key_outcomes.filter((t) => t.trim() !== "");
  }
  if (data.steps !== undefined) {
    updateData.steps = data.steps.filter(
      (s) => s.title.trim() !== "" || s.description.trim() !== "",
    );
  }
  if (data.tools_mentioned !== undefined) {
    updateData.tools_mentioned = data.tools_mentioned.filter(
      (t) => t.name.trim() !== "",
    );
  }
  if (data.constraints !== undefined) {
    updateData.constraints = data.constraints.filter((c) => c.trim() !== "");
  }
  if (data.time_required_minutes !== undefined) {
    updateData.time_required_minutes = data.time_required_minutes;
  }
  if (data.troubleshooting !== undefined) {
    updateData.troubleshooting = data.troubleshooting.filter(
      (t) => t.problem.trim() !== "" || t.fix.trim() !== "",
    );
  }
  if (data.final_checklist !== undefined) {
    updateData.final_checklist = data.final_checklist.filter(
      (item) => item.trim() !== "",
    );
  }
  if (data.faq !== undefined) {
    updateData.faq = data.faq.filter(
      (item) => item.question.trim() !== "" || item.answer.trim() !== "",
    );
  }

  const { error } = await supabase
    .from("hybrid_pages")
    .upsert(updateData as never, {
      onConflict: "video_id",
    });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Hybrid page saved" };
}

// ============================================================================
// Save hybrid-page sections (unified JSON)
// ============================================================================

export async function updateHybridPageSections(
  videoId: string,
  sections: HybridSection[],
): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  const parsed = storedHybridSectionsSchema.safeParse(sections);

  if (!parsed.success) {
    return { error: "Invalid sections data" };
  }

  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  if (!video) {
    return { error: "Video not found" };
  }

  const { error } = await supabase
    .from("hybrid_pages")
    .upsert(
      {
        video_id: videoId,
        sections: parsed.data,
        updated_at: new Date().toISOString(),
      } as never,
      { onConflict: "video_id" },
    );

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/videos/${videoId}`);

  return { success: true, message: "Sections saved" };
}
