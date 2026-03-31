import {
  normalizeLanguageTag,
  normalizeTranscriptSegments,
  transcriptSegmentsToText,
} from "@/lib/transcript";
import type { TranscriptSegment } from "@/types/transcript";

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
  start?: string;
  dur?: string;
  text?: string;
};

type YoutubeTranscriptIoTrack = {
  language?: string;
  transcript?: YoutubeTranscriptIoTrackLine[];
};

type YoutubeTranscriptIoLanguage = {
  label?: string;
  languageCode?: string;
};

type YoutubeTranscriptIoItem = {
  text?: string;
  title?: string;
  languages?: YoutubeTranscriptIoLanguage[];
  tracks?: YoutubeTranscriptIoTrack[];
};

export type YoutubeTranscriptResult = {
  text: string | null;
  segments: TranscriptSegment[];
  language: string | null;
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

function buildTranscriptSegmentsFromTrack(track: YoutubeTranscriptIoTrack | undefined) {
  if (!track?.transcript?.length) {
    return [];
  }

  return normalizeTranscriptSegments(
    track.transcript
      .map((entry) => {
        const start = Number(entry.start);
        const duration = Number(entry.dur);
        const text = entry.text?.trim() || "";

        if (!text || !Number.isFinite(start) || !Number.isFinite(duration)) {
          return null;
        }

        return {
          start_seconds: start,
          end_seconds: start + Math.max(duration, 0),
          text,
        };
      })
      .filter((entry): entry is TranscriptSegment => entry !== null),
  );
}

function buildTranscriptResult(
  segments: TranscriptSegment[],
  language: string | null,
  fullText?: string | null,
): YoutubeTranscriptResult {
  return {
    text: normalizeTranscriptText(fullText) || transcriptSegmentsToText(segments),
    segments,
    language: normalizeLanguageTag(language),
  };
}

function extractTranscript(item: YoutubeTranscriptIoItem | undefined): YoutubeTranscriptResult {
  const transcriptLanguage =
    normalizeLanguageTag(item?.languages?.[0]?.languageCode) ||
    normalizeLanguageTag(item?.tracks?.[0]?.language);
  const fullTranscript = normalizeTranscriptText(item?.text);
  if (fullTranscript) {
    const englishTrack = item?.tracks?.find((track) =>
      normalizeLanguageTag(track.language)?.startsWith("en"),
    );
    const segments = buildTranscriptSegmentsFromTrack(englishTrack || item?.tracks?.[0]);
    const language =
      normalizeLanguageTag(englishTrack?.language) || transcriptLanguage;

    return buildTranscriptResult(segments, language, fullTranscript);
  }

  const englishTrack = item?.tracks?.find((track) =>
    normalizeLanguageTag(track.language)?.startsWith("en"),
  );
  const englishSegments = buildTranscriptSegmentsFromTrack(englishTrack);
  if (englishSegments.length > 0) {
    return buildTranscriptResult(
      englishSegments,
      normalizeLanguageTag(englishTrack?.language) || transcriptLanguage,
    );
  }

  const fallbackTrack = item?.tracks?.[0];
  return buildTranscriptResult(
    buildTranscriptSegmentsFromTrack(fallbackTrack),
    normalizeLanguageTag(fallbackTrack?.language) || transcriptLanguage,
  );
}

export async function fetchPublicYoutubeTranscript(
  youtubeId: string,
): Promise<YoutubeTranscriptResult> {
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
      return {
        text: null,
        segments: [],
        language: null,
      };
    }

    const items = (await response.json()) as YoutubeTranscriptIoItem[];
    return extractTranscript(items[0]);
  } catch (error) {
    console.error("Failed to fetch transcript from youtube-transcript.io:", error);
    return {
      text: null,
      segments: [],
      language: null,
    };
  }
}
