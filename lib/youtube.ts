const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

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

function parseTranscriptXml(xml: string): string | null {
  const texts: string[] = [];
  const regex = /<text[^>]*>([\s\S]*?)<\/text>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(xml)) !== null) {
    const decoded = match[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (decoded) {
      texts.push(decoded);
    }
  }

  return texts.length > 0 ? texts.join(" ").replace(/\s+/g, " ").trim() : null;
}

export async function fetchPublicYoutubeTranscript(
  youtubeId: string,
): Promise<string | null> {
  try {
    const pageResponse = await fetch(
      `https://www.youtube.com/watch?v=${youtubeId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Cookie: "CONSENT=PENDING+987",
        },
      },
    );

    if (!pageResponse.ok) return null;

    const html = await pageResponse.text();

    // Extract captions data from the page's player response
    const playerResponseMatch = html.match(
      /ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var\s|<\/script>)/,
    );
    if (!playerResponseMatch?.[1]) return null;

    let playerResponse: {
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: { baseUrl?: string; languageCode?: string; kind?: string }[];
        };
      };
    };

    try {
      playerResponse = JSON.parse(playerResponseMatch[1]);
    } catch {
      return null;
    }

    const captionTracks =
      playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
    if (!captionTracks || captionTracks.length === 0) return null;

    // Pick best track: prefer English non-ASR, then English ASR, then first non-ASR, then first
    const scored = captionTracks.map((track) => {
      let score = 0;
      if (track.kind !== "asr") score += 2;
      if (track.languageCode === "en") score += 1;
      return { track, score };
    });
    scored.sort((a, b) => b.score - a.score);

    const bestTrack = scored[0]?.track;
    if (!bestTrack?.baseUrl) return null;

    // Fetch the transcript XML
    const transcriptResponse = await fetch(bestTrack.baseUrl);
    if (!transcriptResponse.ok) return null;

    const transcriptXml = await transcriptResponse.text();
    return parseTranscriptXml(transcriptXml);
  } catch (error) {
    console.error("Failed to fetch public YouTube transcript:", error);
    return null;
  }
}
