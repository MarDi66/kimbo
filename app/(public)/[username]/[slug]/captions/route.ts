import { createClient } from "@/lib/supabase/server";
import { buildWebVtt, normalizeLanguageTag, parseTranscriptSegments } from "@/lib/transcript";
import type { Profile, Video } from "@/types/database";

type Params = Promise<{ username: string; slug: string }>;

export async function GET(
  _request: Request,
  { params }: { params: Params },
) {
  const { username, slug } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .single<Pick<Profile, "id">>();

  if (!profile) {
    return new Response("Not found", { status: 404 });
  }

  const { data: video } = await supabase
    .from("videos")
    .select("transcript_segments, transcript_language, api_video_language")
    .eq("user_id", profile.id)
    .eq("slug", slug)
    .eq("status", "published")
    .single<
      Pick<Video, "transcript_segments" | "transcript_language" | "api_video_language">
    >();

  if (!video) {
    return new Response("Not found", { status: 404 });
  }

  const segments = parseTranscriptSegments(video.transcript_segments);
  const vtt = buildWebVtt(segments);

  if (!vtt) {
    return new Response("Not found", { status: 404 });
  }

  const language =
    normalizeLanguageTag(video.transcript_language || video.api_video_language) || "en";

  return new Response(vtt, {
    status: 200,
    headers: {
      "Content-Type": "text/vtt; charset=utf-8",
      "Content-Language": language,
    },
  });
}
