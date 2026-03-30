const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const YOUTUBE_TRANSCRIPT_API_BASE =
  "https://www.youtube-transcript.io/api/transcripts";

export type YoutubeVideoListItem = {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  has_captions: boolean;
};

export type YoutubeVideoDetails = YoutubeVideoListItem & {
  channel_id: string | null;
};

type YoutubeTranscriptIoTrackLine = {
  text?: string;
};

type YoutubeTranscriptIoTrack = {
  language?: string;
  transcript?: YoutubeTranscriptIoTrackLine[];
};

type YoutubeTranscriptIoItem = {
  text?: string;
  tracks?: YoutubeTranscriptIoTrack[];
};

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || response.statusText);
  }

  console.log("Fetched from YouTube API:", url, "Response:", text);

  return text ? (JSON.parse(text) as T) : ({} as T);
}

function parseDurationToSeconds(duration: string | undefined) {
  if (!duration) return null;
  const match = duration.match(
    /P(?:\d+Y)?(?:\d+M)?(?:\d+D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/,
  );
  if (!match) return null;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function pickThumbnail(thumbnails: Record<string, { url?: string }> | undefined) {
  if (!thumbnails) return null;
  return (
    thumbnails.maxres?.url ||
    thumbnails.standard?.url ||
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.default?.url ||
    null
  );
}

// ============================================================================
// Public API (no OAuth required)
// ============================================================================

function getYoutubeApiKey() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("Missing YOUTUBE_API_KEY");
  }
  return apiKey;
}

function getYoutubeTranscriptIoApiToken() {
  const apiToken = process.env.YOUTUBE_TRANSCRIPT_IO_API_TOKEN;
  if (!apiToken) {
    throw new Error("Missing YOUTUBE_TRANSCRIPT_IO_API_TOKEN");
  }
  return apiToken;
}

export async function fetchYoutubeVideoDetailsPublic(
  youtubeId: string,
): Promise<YoutubeVideoDetails> {
  const apiKey = getYoutubeApiKey();
  const details = await fetchJson<{
    items?: {
      id: string;
      snippet?: {
        title?: string;
        description?: string;
        thumbnails?: Record<string, { url?: string }>;
        publishedAt?: string;
        channelId?: string;
      };
      contentDetails?: { duration?: string; caption?: string };
    }[];
  }>(
    `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails&id=${youtubeId}&key=${apiKey}`,
  );

  const item = details.items?.[0];
  if (!item) {
    throw new Error("YouTube video not found or is not public");
  }

  return {
    id: item.id,
    title: item.snippet?.title || "Untitled video",
    description: item.snippet?.description || "",
    thumbnail_url: pickThumbnail(item.snippet?.thumbnails),
    published_at: item.snippet?.publishedAt || null,
    duration_seconds: parseDurationToSeconds(item.contentDetails?.duration),
    has_captions: item.contentDetails?.caption === "true",
    channel_id: item.snippet?.channelId || null,
  };
}

function normalizeTranscriptText(text: string | null | undefined) {
  return text?.replace(/\s+/g, " ").trim() || null;
}

function buildTranscriptFromTrack(track: YoutubeTranscriptIoTrack | undefined) {
  if (!track?.transcript?.length) {
    return null;
  }

  const text = track.transcript
    .map((entry) => entry.text?.trim() || "")
    .filter(Boolean)
    .join(" ");

  return normalizeTranscriptText(text);
}

function extractTranscriptText(item: YoutubeTranscriptIoItem | undefined) {
  const fullTranscript = normalizeTranscriptText(item?.text);
  if (fullTranscript) {
    return fullTranscript;
  }

  const englishTrack = item?.tracks?.find((track) => track.language === "en");
  const englishTranscript = buildTranscriptFromTrack(englishTrack);
  if (englishTranscript) {
    return englishTranscript;
  }

  return buildTranscriptFromTrack(item?.tracks?.[0]);
}

export async function fetchPublicYoutubeTranscript(
  youtubeId: string,
): Promise<string | null> {
  try {
    const apiToken = getYoutubeTranscriptIoApiToken();
    const response = await fetch(YOUTUBE_TRANSCRIPT_API_BASE, {
      method: "POST",
      headers: {
        Authorization: `Basic ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ids: [youtubeId] }),
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("youtube-transcript.io returned an error:", errorText);
      return null;
    }

    const items = (await response.json()) as YoutubeTranscriptIoItem[];
    return extractTranscriptText(items[0]);
  } catch (error) {
    console.error("Failed to fetch transcript from youtube-transcript.io:", error);
    return null;
  }
}
