import { createAdminClient } from "@/lib/supabase/admin";
import { parseSrt } from "@/lib/srt-parser";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";

export type YoutubeOAuthTokens = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  id_token?: string;
};

export type YoutubeChannel = {
  id: string;
  title: string;
};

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

export type YoutubeListResponse = {
  videos: YoutubeVideoListItem[];
  nextPageToken?: string;
  prevPageToken?: string;
};

type YoutubeAccountRow = {
  refresh_token: string;
  access_token: string | null;
  access_token_expires_at: string | null;
};

type YoutubeCaptionsTrack = {
  id: string;
  language: string | null;
  track_kind: string | null;
  is_auto_synced: boolean | null;
};

type RefreshTokenOptions = {
  forceRefresh?: boolean;
};

type GoogleOAuthErrorPayload = {
  error?: string;
  error_description?: string;
};

type GoogleApiErrorPayload = {
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
};

function getYoutubeClientId() {
  const clientId = process.env.YOUTUBE_OAUTH_CLIENT_ID;
  if (!clientId) {
    throw new Error("Missing YOUTUBE_OAUTH_CLIENT_ID");
  }
  return clientId;
}

function getYoutubeClientSecret() {
  const clientSecret = process.env.YOUTUBE_OAUTH_CLIENT_SECRET;
  if (!clientSecret) {
    throw new Error("Missing YOUTUBE_OAUTH_CLIENT_SECRET");
  }
  return clientSecret;
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || response.statusText);
  }

  return text ? (JSON.parse(text) as T) : ({} as T);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function parseJsonSafely<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function isGoogleInvalidGrantError(error: unknown) {
  const message = getErrorMessage(error);
  const payload = parseJsonSafely<GoogleOAuthErrorPayload>(message);

  if (payload?.error === "invalid_grant") {
    return true;
  }

  const normalizedMessage = message.toLowerCase();
  return (
    normalizedMessage.includes("invalid_grant") ||
    normalizedMessage.includes("expired or revoked")
  );
}

function isYoutubeUnauthenticatedError(error: unknown) {
  const message = getErrorMessage(error);
  const payload = parseJsonSafely<GoogleApiErrorPayload>(message);
  const status = payload?.error?.status;
  const code = payload?.error?.code;

  if (status === "UNAUTHENTICATED" || code === 401) {
    return true;
  }

  const normalizedMessage = message.toLowerCase();
  return (
    normalizedMessage.includes("unauthenticated") ||
    normalizedMessage.includes("invalid authentication credentials")
  );
}

export function isYoutubeReauthRequiredError(error: unknown) {
  if (isGoogleInvalidGrantError(error)) {
    return true;
  }

  const message = getErrorMessage(error).toLowerCase();
  return (
    message.includes("authorization expired") ||
    message.includes("token has been expired or revoked")
  );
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

function cleanCaptionToTranscript(text: string) {
  const stripped = text
    .replace(/^WEBVTT\s*/i, "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !/^\d+$/.test(line))
    .filter((line) => !line.includes("-->"))
    .filter((line) => !line.startsWith("NOTE"))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped || null;
}

function parseCaptionToTranscript(captionText: string) {
  try {
    const parsed = parseSrt(captionText);
    return parsed.text || null;
  } catch {
    return cleanCaptionToTranscript(captionText);
  }
}

async function refreshYoutubeAccessToken(refreshToken: string) {
  const body = new URLSearchParams({
    client_id: getYoutubeClientId(),
    client_secret: getYoutubeClientSecret(),
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  return fetchJson<YoutubeOAuthTokens>(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
}

export async function getYoutubeAccessToken(
  userId: string,
  options?: RefreshTokenOptions,
) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("youtube_accounts")
    .select("refresh_token, access_token, access_token_expires_at")
    .eq("user_id", userId)
    .single<YoutubeAccountRow>();

  if (error || !data) {
    throw new Error("YouTube account not connected");
  }

  const expiresAt = data.access_token_expires_at
    ? new Date(data.access_token_expires_at).getTime()
    : 0;
  const isExpired =
    options?.forceRefresh || !data.access_token || expiresAt - Date.now() < 60_000;

  if (!isExpired) {
    return data.access_token as string;
  }

  let refreshed: YoutubeOAuthTokens;
  try {
    refreshed = await refreshYoutubeAccessToken(data.refresh_token);
  } catch (error) {
    if (!isGoogleInvalidGrantError(error)) {
      throw error;
    }

    const { error: deleteError } = await admin
      .from("youtube_accounts")
      .delete()
      .eq("user_id", userId);

    if (deleteError) {
      console.error("Failed to clear revoked YouTube connection:", deleteError);
    }

    throw new Error("YouTube authorization expired. Please reconnect your account.");
  }

  if (!refreshed.access_token) {
    throw new Error("Failed to refresh YouTube access token");
  }

  const newExpiresAt = refreshed.expires_in
    ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
    : null;

  await admin
    .from("youtube_accounts")
    .update({
      access_token: refreshed.access_token,
      access_token_expires_at: newExpiresAt,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("user_id", userId);

  return refreshed.access_token;
}

export async function withYoutubeAuthRetry<T>(
  userId: string,
  operation: (accessToken: string) => Promise<T>,
) {
  const accessToken = await getYoutubeAccessToken(userId);

  try {
    return await operation(accessToken);
  } catch (error) {
    if (!isYoutubeUnauthenticatedError(error)) {
      throw error;
    }

    const refreshedAccessToken = await getYoutubeAccessToken(userId, {
      forceRefresh: true,
    });
    return operation(refreshedAccessToken);
  }
}

export async function fetchYoutubeChannel(accessToken: string) {
  const response = await fetchJson<{
    items?: { id: string; snippet?: { title?: string } }[];
  }>(`${YOUTUBE_API_BASE}/channels?part=snippet&mine=true`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const channel = response.items?.[0];
  if (!channel?.id) {
    throw new Error("Unable to read YouTube channel");
  }

  return {
    id: channel.id,
    title: channel.snippet?.title || "YouTube Channel",
  } satisfies YoutubeChannel;
}

export async function listYoutubeVideos(
  accessToken: string,
  params: { query?: string; pageToken?: string; pageSize?: number },
): Promise<YoutubeListResponse> {
  const searchParams = new URLSearchParams({
    part: "snippet",
    forMine: "true",
    type: "video",
    maxResults: String(params.pageSize ?? 12),
  });

  if (params.query) {
    searchParams.set("q", params.query);
  }
  if (params.pageToken) {
    searchParams.set("pageToken", params.pageToken);
  }

  const search = await fetchJson<{
    items?: { id?: { videoId?: string }; snippet?: Record<string, unknown> }[];
    nextPageToken?: string;
    prevPageToken?: string;
  }>(`${YOUTUBE_API_BASE}/search?${searchParams.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const videoIds =
    search.items
      ?.map((item) => item.id?.videoId)
      .filter((id): id is string => !!id) || [];

  if (videoIds.length === 0) {
    return { videos: [], nextPageToken: search.nextPageToken };
  }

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
    `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails&id=${videoIds.join(",")}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  const videos = (details.items || []).map((item) => ({
    id: item.id,
    title: item.snippet?.title || "Untitled video",
    description: item.snippet?.description || "",
    thumbnail_url: pickThumbnail(item.snippet?.thumbnails),
    published_at: item.snippet?.publishedAt || null,
    duration_seconds: parseDurationToSeconds(item.contentDetails?.duration),
    has_captions: item.contentDetails?.caption === "true",
  }));

  return {
    videos,
    nextPageToken: search.nextPageToken,
    prevPageToken: search.prevPageToken,
  };
}

export async function fetchYoutubeVideoDetails(
  accessToken: string,
  youtubeId: string,
): Promise<YoutubeVideoDetails> {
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
    `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails&id=${youtubeId}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  const item = details.items?.[0];
  if (!item) {
    throw new Error("YouTube video not found");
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

async function listCaptionsTracks(
  accessToken: string,
  youtubeId: string,
): Promise<YoutubeCaptionsTrack[]> {
  const data = await fetchJson<{
    items?: {
      id: string;
      snippet?: {
        language?: string;
        trackKind?: string;
        isAutoSynced?: boolean;
      };
    }[];
  }>(`${YOUTUBE_API_BASE}/captions?part=snippet&videoId=${youtubeId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return (
    data.items?.map((item) => ({
      id: item.id,
      language: item.snippet?.language ?? null,
      track_kind: item.snippet?.trackKind ?? null,
      is_auto_synced: item.snippet?.isAutoSynced ?? null,
    })) || []
  );
}

function pickCaptionTrack(tracks: YoutubeCaptionsTrack[]) {
  if (tracks.length === 0) return null;

  const preferredLanguage = "en";
  const scored = tracks.map((track) => {
    let score = 0;
    if (track.track_kind === "standard") score += 3;
    if (track.language === preferredLanguage) score += 2;
    if (track.is_auto_synced === false) score += 1;
    return { track, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.track ?? null;
}

export async function fetchYoutubeTranscript(
  accessToken: string,
  youtubeId: string,
): Promise<string | null> {
  const tracks = await listCaptionsTracks(accessToken, youtubeId);
  const track = pickCaptionTrack(tracks);

  if (!track) return null;

  const url = `${YOUTUBE_API_BASE}/captions/${track.id}?tfmt=srt`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    return null;
  }

  const captionText = await response.text();
  return parseCaptionToTranscript(captionText);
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
