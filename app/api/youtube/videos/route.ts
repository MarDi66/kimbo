import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isYoutubeReauthRequiredError,
  listYoutubeVideos,
  withYoutubeAuthRetry,
} from "@/lib/youtube";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() || undefined;
  const pageToken = url.searchParams.get("pageToken") || undefined;
  const pageSize = Number(url.searchParams.get("pageSize") || 12);

  try {
    const results = await withYoutubeAuthRetry(user.id, (accessToken) =>
      listYoutubeVideos(accessToken, {
        query,
        pageToken,
        pageSize: Number.isFinite(pageSize) ? pageSize : 12,
      }),
    );

    const ids = results.videos.map((video) => video.id);
    let importedMap = new Map<string, string>();

    if (ids.length > 0) {
      const { data: imported } = await supabase
        .from("videos")
        .select("id, youtube_id")
        .eq("user_id", user.id)
        .in("youtube_id", ids)
        .overrideTypes<{ id: string; youtube_id: string | null }[]>();

      importedMap = new Map(
        (imported || [])
          .filter((item) => item.youtube_id)
          .map((item) => [item.youtube_id as string, item.id]),
      );
    }

    const videos = results.videos.map((video) => ({
      ...video,
      already_imported: importedMap.has(video.id),
      existing_video_id: importedMap.get(video.id) || null,
    }));

    return NextResponse.json({
      videos,
      nextPageToken: results.nextPageToken || null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to list YouTube videos:", error);
    if (message.includes("not connected")) {
      return NextResponse.json(
        { error: "YouTube account not connected" },
        { status: 403 },
      );
    }
    if (isYoutubeReauthRequiredError(error)) {
      return NextResponse.json(
        { error: "YouTube authorization expired. Please reconnect your account." },
        { status: 403 },
      );
    }
    return NextResponse.json(
      { error: "Failed to load YouTube videos" },
      { status: 500 },
    );
  }
}
