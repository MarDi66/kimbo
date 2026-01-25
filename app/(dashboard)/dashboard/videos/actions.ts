"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

export type ActionState = {
  error?: string;
  success?: boolean;
  message?: string;
};

// ============================================================================
// Video Actions
// ============================================================================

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
  const transcript = formData.get("transcript") as string;
  const targetQuestion = formData.get("target_question") as string;

  if (!title || !targetQuestion) {
    return { error: "Title and target question are required" };
  }

  const { error } = await supabase
    .from("videos")
    .update({
      title,
      slug: slugify(title),
      description: description || null,
      transcript: transcript || null,
      target_question: targetQuestion,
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

export async function publishVideo(videoId: string): Promise<ActionState> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated" };
  }

  // Check if hybrid page exists and has required content
  type VideoWithHybridPage = {
    id: string;
    hybrid_pages:
      | { introduction?: string | null }[]
      | { introduction?: string | null }
      | null;
  };

  const { data: video } = await supabase
    .from("videos")
    .select("*, hybrid_pages(*)")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single<VideoWithHybridPage>();

  if (!video) {
    return { error: "Video not found" };
  }

  // Handle hybrid_pages being an array or single object
  const hybridPages = video.hybrid_pages as
    | { introduction?: string | null }[]
    | { introduction?: string | null }
    | null;
  const hybridPage = Array.isArray(hybridPages) ? hybridPages[0] : hybridPages;

  if (!hybridPage?.introduction) {
    return {
      error: "Please add an introduction to your hybrid page before publishing",
    };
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
    meta_title?: string;
    meta_description?: string;
    key_takeaways?: string[];
    steps?: { title: string; description: string }[];
    tools_mentioned?: { name: string; url?: string }[];
    constraints?: string[];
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
