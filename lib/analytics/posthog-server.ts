import "server-only";

type PostHogQueryResponse = {
  results?: unknown;
  error?: string;
};

export type PostHogTrendPoint = {
  key: string;
  total: number;
};

export type PostHogTopVideo = {
  videoId: string;
  videoSlug: string | null;
  total: number;
};

export type PostHogPublicAnalytics = {
  enabled: boolean;
  totalViews: number;
  uniqueVisitors: number;
  trend: PostHogTrendPoint[];
  topVideos: PostHogTopVideo[];
  error?: string;
};

const FALLBACK_HOST = "https://app.posthog.com";

function getPostHogHost() {
  return (
    process.env.POSTHOG_HOST?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.replace(/\/$/, "") ||
    FALLBACK_HOST
  );
}

function getPostHogConfig() {
  const personalApiKey = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;

  if (!personalApiKey || !projectId) {
    return null;
  }

  return { personalApiKey, projectId, host: getPostHogHost() };
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function extractRows(result: unknown) {
  if (Array.isArray(result)) return result as unknown[];
  if (result && typeof result === "object") {
    const maybeResults = (result as { results?: unknown }).results;
    if (Array.isArray(maybeResults)) return maybeResults as unknown[];
    if (maybeResults && typeof maybeResults === "object") {
      const nested = (maybeResults as { results?: unknown }).results;
      if (Array.isArray(nested)) return nested as unknown[];
    }
  }
  return [];
}

function toNumber(value: unknown) {
  const numberValue =
    typeof value === "number" ? value : Number.parseFloat(String(value));
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function toStringValue(value: unknown) {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return null;
  return String(value);
}

async function queryPostHog(
  body: Record<string, unknown>,
): Promise<PostHogQueryResponse> {
  const config = getPostHogConfig();
  if (!config) {
    return { error: "PostHog not configured." };
  }

  const response = await fetch(
    `${config.host}/api/projects/${config.projectId}/query/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.personalApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const text = await response.text();
    return {
      error: `PostHog query failed (${response.status}): ${text}`,
    };
  }

  return (await response.json()) as PostHogQueryResponse;
}

export async function getPublicAnalyticsForUser(
  userId: string,
  days = 30,
): Promise<PostHogPublicAnalytics> {
  const config = getPostHogConfig();

  if (!config) {
    return {
      enabled: false,
      totalViews: 0,
      uniqueVisitors: 0,
      trend: [],
      topVideos: [],
      error: "PostHog is not configured.",
    };
  }

  if (!isUuid(userId)) {
    return {
      enabled: true,
      totalViews: 0,
      uniqueVisitors: 0,
      trend: [],
      topVideos: [],
      error: "Invalid user id for analytics.",
    };
  }

  const safeDays = Math.max(1, Math.min(days, 365));
  const safeUserId = userId.replace(/'/g, "''");

  const overviewQuery = {
    kind: "HogQLQuery",
    query: `
      SELECT
        count() AS total_views,
        uniq(distinct_id) AS unique_visitors
      FROM events
      WHERE event = 'public_hybrid_page_viewed'
        AND properties.owner_user_id = '${safeUserId}'
        AND timestamp >= now() - INTERVAL ${safeDays} DAY
    `,
  };

  const trendQuery = {
    kind: "HogQLQuery",
    query: `
      SELECT
        toStartOfDay(timestamp) AS day,
        count() AS total
      FROM events
      WHERE event = 'public_hybrid_page_viewed'
        AND properties.owner_user_id = '${safeUserId}'
        AND timestamp >= now() - INTERVAL ${safeDays} DAY
      GROUP BY day
      ORDER BY day ASC
    `,
  };

  const topVideosQuery = {
    kind: "HogQLQuery",
    query: `
      SELECT
        properties.video_id AS video_id,
        any(properties.video_slug) AS video_slug,
        count() AS total
      FROM events
      WHERE event = 'public_hybrid_page_viewed'
        AND properties.owner_user_id = '${safeUserId}'
        AND timestamp >= now() - INTERVAL ${safeDays} DAY
      GROUP BY video_id
      ORDER BY total DESC
      LIMIT 10
    `,
  };

  try {
    const [overviewResponse, trendResponse, topVideosResponse] =
      await Promise.all([
        queryPostHog({ query: overviewQuery }),
        queryPostHog({ query: trendQuery }),
        queryPostHog({ query: topVideosQuery }),
      ]);

    if (overviewResponse.error || trendResponse.error || topVideosResponse.error) {
      return {
        enabled: true,
        totalViews: 0,
        uniqueVisitors: 0,
        trend: [],
        topVideos: [],
        error:
          overviewResponse.error ||
          trendResponse.error ||
          topVideosResponse.error,
      };
    }

    const overviewRows = extractRows(overviewResponse.results);
    const overviewRow = overviewRows[0] as unknown[] | undefined;

    const totalViews = overviewRow ? toNumber(overviewRow[0]) : 0;
    const uniqueVisitors = overviewRow ? toNumber(overviewRow[1]) : 0;

    const trendRows = extractRows(trendResponse.results);
    const trend = trendRows
      .map((row) => {
        if (!Array.isArray(row)) return null;
        const dayValue = toStringValue(row[0]);
        if (!dayValue) return null;
        const dateKey = new Date(dayValue).toISOString().slice(0, 10);
        return {
          key: dateKey,
          total: toNumber(row[1]),
        };
      })
      .filter((point): point is PostHogTrendPoint => Boolean(point));

    const topRows = extractRows(topVideosResponse.results);
    const topVideos = topRows
      .map((row) => {
        if (!Array.isArray(row)) return null;
        const videoId = toStringValue(row[0]);
        if (!videoId) return null;
        return {
          videoId,
          videoSlug: toStringValue(row[1]),
          total: toNumber(row[2]),
        };
      })
      .filter((item): item is PostHogTopVideo => Boolean(item));

    return {
      enabled: true,
      totalViews,
      uniqueVisitors,
      trend,
      topVideos,
    };
  } catch (error) {
    return {
      enabled: true,
      totalViews: 0,
      uniqueVisitors: 0,
      trend: [],
      topVideos: [],
      error: error instanceof Error ? error.message : "PostHog query failed.",
    };
  }
}
