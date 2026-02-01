import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Analytics Dashboard",
};

const AI_BOTS = [
  "ChatGPT",
  "GPTBot",
  "Claude",
  "Anthropic",
  "Perplexity",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
  "Cohere",
];

const SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "DuckDuckBot",
  "Baiduspider",
  "YandexBot",
  "Sogou",
  "Exabot",
];

const SOCIAL_BOTS = [
  "FacebookBot",
  "Facebook",
  "Twitterbot",
  "LinkedInBot",
  "Slackbot",
  "Discordbot",
  "WhatsApp",
  "TelegramBot",
];

type BotCategory = "ai" | "search" | "social" | "other";

type TrendPoint = {
  key: string;
  label: string;
  total: number;
  ai: number;
  search: number;
  social: number;
  other: number;
};

type VideoMetric = {
  id: string;
  title: string;
  slug: string;
  total: number;
  ai: number;
  search: number;
  social: number;
  other: number;
  lastVisit: string;
};

type CrawlerLogRow = {
  bot_name: string | null;
  timestamp: string;
  video_id: string | null;
  videos: {
    id: string;
    title: string;
    slug: string;
    user_id: string;
  };
};

const CATEGORY_LABELS: Record<BotCategory, string> = {
  ai: "AI",
  search: "Search",
  social: "Social",
  other: "Other",
};

const CATEGORY_COLORS: Record<BotCategory, string> = {
  ai: "var(--chart-1)",
  search: "var(--chart-2)",
  social: "var(--chart-3)",
  other: "var(--chart-4)",
};

function startOfDayUTC(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function addDaysUTC(date: Date, days: number) {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days,
    ),
  );
}

function toDayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatRelative(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function getBotCategory(botName: string | null): BotCategory {
  if (!botName) return "other";
  if (AI_BOTS.includes(botName)) return "ai";
  if (SEARCH_BOTS.includes(botName)) return "search";
  if (SOCIAL_BOTS.includes(botName)) return "social";
  return "other";
}

function getDelta(current: number, previous: number) {
  if (previous === 0) {
    return {
      label: current === 0 ? "0%" : "New",
      direction: "neutral" as const,
    };
  }

  const change = ((current - previous) / previous) * 100;
  if (change === 0) {
    return { label: "0%", direction: "neutral" as const };
  }

  return {
    label: `${change > 0 ? "+" : ""}${change.toFixed(1)}%`,
    direction: change > 0 ? ("up" as const) : ("down" as const),
  };
}

function TrendLineChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
        No trend data yet
      </div>
    );
  }

  const values = data.map((point) => point.total);
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = Math.max(maxValue - minValue, 1);
  const width = 120;
  const height = 40;

  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - ((value - minValue) / range) * height;
    return `${x},${y}`;
  });

  const linePath = points.length > 0 ? `M${points.join(" L ")}` : "";
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full">
      <path d={areaPath} fill="var(--chart-1)" fillOpacity={0.12} />
      <path d={linePath} fill="none" stroke="var(--chart-1)" strokeWidth={2} />
    </svg>
  );
}

function DeltaIndicator({ current, previous }: { current: number; previous: number }) {
  const delta = getDelta(current, previous);
  const colorClass =
    delta.direction === "up"
      ? "text-green-600 dark:text-green-400"
      : delta.direction === "down"
        ? "text-red-600 dark:text-red-400"
        : "text-muted-foreground";

  return <span className={`text-xs font-medium ${colorClass}`}>{delta.label}</span>;
}

export default async function AnalyticsDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const trendDays = 30;
  const compareDays = 30;
  const todayUtc = startOfDayUTC(new Date());
  const lastPeriodStart = addDaysUTC(todayUtc, -(compareDays - 1));
  const previousPeriodStart = addDaysUTC(todayUtc, -((compareDays * 2) - 1));

  const { data: crawlerLogs, error } = await supabase
    .from("crawler_logs")
    .select(
      `
        bot_name,
        timestamp,
        video_id,
        videos!inner(id, title, slug, user_id)
      `,
    )
    .eq("videos.user_id", user.id)
    .gte("timestamp", previousPeriodStart.toISOString())
    .order("timestamp", { ascending: true })
    .overrideTypes<CrawlerLogRow[]>();

  if (error) {
    console.error("Error fetching crawler logs:", error);
  }

  const logs = crawlerLogs ?? [];

  const trendData: TrendPoint[] = Array.from({ length: trendDays }, (_, index) => {
    const date = addDaysUTC(lastPeriodStart, index);
    return {
      key: toDayKey(date),
      label: formatShortDate(date),
      total: 0,
      ai: 0,
      search: 0,
      social: 0,
      other: 0,
    };
  });

  const trendIndex = new Map(trendData.map((point, index) => [point.key, index]));

  const totals = {
    last: { total: 0, ai: 0, search: 0, social: 0, other: 0 },
    previous: { total: 0, ai: 0, search: 0, social: 0, other: 0 },
  };

  const videoMap = new Map<string, VideoMetric>();

  for (const log of logs) {
    const logDate = new Date(log.timestamp);
    const logDay = startOfDayUTC(logDate);
    const isLastPeriod = logDay >= lastPeriodStart;
    const isPreviousPeriod = logDay >= previousPeriodStart && logDay < lastPeriodStart;

    if (!isLastPeriod && !isPreviousPeriod) continue;

    const category = getBotCategory(log.bot_name);

    if (isLastPeriod) {
      totals.last.total += 1;
      totals.last[category] += 1;
    }

    if (isPreviousPeriod) {
      totals.previous.total += 1;
      totals.previous[category] += 1;
    }

    if (isLastPeriod) {
      const trendKey = toDayKey(logDay);
      const trendPosition = trendIndex.get(trendKey);
      if (trendPosition !== undefined) {
        trendData[trendPosition].total += 1;
        trendData[trendPosition][category] += 1;
      }

      if (log.videos) {
        const existing = videoMap.get(log.videos.id);
        if (existing) {
          existing.total += 1;
          existing[category] += 1;
          if (new Date(existing.lastVisit) < logDate) {
            existing.lastVisit = log.timestamp;
          }
        } else {
          videoMap.set(log.videos.id, {
            id: log.videos.id,
            title: log.videos.title,
            slug: log.videos.slug,
            total: 1,
            ai: category === "ai" ? 1 : 0,
            search: category === "search" ? 1 : 0,
            social: category === "social" ? 1 : 0,
            other: category === "other" ? 1 : 0,
            lastVisit: log.timestamp,
          });
        }
      }
    }
  }

  const categorySummary = (Object.keys(CATEGORY_LABELS) as BotCategory[]).map(
    (category) => ({
      id: category,
      label: CATEGORY_LABELS[category],
      value: totals.last[category],
      color: CATEGORY_COLORS[category],
    }),
  );

  const totalLastPeriod = totals.last.total;

  const comparisonRows = [
    {
      label: "Total visits",
      current: totals.last.total,
      previous: totals.previous.total,
    },
    { label: "AI bots", current: totals.last.ai, previous: totals.previous.ai },
    {
      label: "Search bots",
      current: totals.last.search,
      previous: totals.previous.search,
    },
    {
      label: "Social bots",
      current: totals.last.social,
      previous: totals.previous.social,
    },
    {
      label: "Other bots",
      current: totals.last.other,
      previous: totals.previous.other,
    },
  ];

  const topVideos = Array.from(videoMap.values()).sort((a, b) => b.total - a.total);

  const averageDailyVisits = trendDays > 0 ? totalLastPeriod / trendDays : 0;
  const trendRangeLabel = `${trendData[0]?.label ?? ""} - ${trendData.at(-1)?.label ?? ""}`;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          Analytics Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track crawler visibility, AI discovery, and Hybrid Page performance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Crawler visits (30d)"
          value={totals.last.total}
          delta={<DeltaIndicator current={totals.last.total} previous={totals.previous.total} />}
          footer={`Avg ${averageDailyVisits.toFixed(1)} / day`}
        />
        <StatCard
          title="AI bot visits"
          value={totals.last.ai}
          delta={<DeltaIndicator current={totals.last.ai} previous={totals.previous.ai} />}
          footer="LLM discovery"
        />
        <StatCard
          title="Search bot visits"
          value={totals.last.search}
          delta={<DeltaIndicator current={totals.last.search} previous={totals.previous.search} />}
          footer="Search indexing"
        />
        <StatCard
          title="Social bot visits"
          value={totals.last.social}
          delta={<DeltaIndicator current={totals.last.social} previous={totals.previous.social} />}
          footer="Social previews"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border/50 lg:col-span-2">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Crawler visit trends</CardTitle>
            <CardDescription className="text-sm">
              {trendRangeLabel} | last {trendDays} days
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <TrendLineChart data={trendData} />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{totalLastPeriod} total visits</span>
              <span>{totals.last.ai} AI visits</span>
              <span>{totals.last.search} search visits</span>
              <span>{totals.last.social} social visits</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Bot category mix</CardTitle>
            <CardDescription className="text-sm">
              Share of visits by category (30d)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            {totalLastPeriod === 0 ? (
              <p className="text-sm text-muted-foreground">
                No crawler traffic yet. Publish your hybrid pages to start collecting data.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                  {categorySummary.map((category) => {
                    const width = totalLastPeriod
                      ? (category.value / totalLastPeriod) * 100
                      : 0;
                    return (
                      <span
                        key={category.id}
                        className="h-full"
                        style={{ width: `${width}%`, backgroundColor: category.color }}
                      />
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {categorySummary.map((category) => {
                    const percent = totalLastPeriod
                      ? Math.round((category.value / totalLastPeriod) * 100)
                      : 0;
                    return (
                      <div
                        key={category.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          <span className="text-muted-foreground">
                            {category.label}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {category.value} - {percent}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-lg sm:text-xl">Historical comparison</CardTitle>
          <CardDescription className="text-sm">
            Last {compareDays} days vs previous {compareDays} days
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {comparisonRows.map((row) => (
              <div
                key={row.label}
                className="rounded-lg border border-border bg-card/50 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{row.label}</span>
                  <DeltaIndicator current={row.current} previous={row.previous} />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-lg font-semibold text-foreground">
                    {row.current}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    prev {row.previous}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg sm:text-xl">Per-video performance</CardTitle>
              <CardDescription className="text-sm">
                Visits and category mix across your hybrid pages (30d)
              </CardDescription>
            </div>
            <Badge variant="secondary" className="w-fit">
              {topVideos.length} videos with traffic
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          {topVideos.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No crawler visits recorded yet for your videos.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-180">
                <div className="grid grid-cols-[minmax(0,2fr)_repeat(4,auto)] gap-4 border-b border-border pb-2 text-xs font-medium text-muted-foreground">
                  <span>Video</span>
                  <span className="text-right">Total</span>
                  <span className="text-right">AI</span>
                  <span className="text-right">Search</span>
                  <span className="text-right">Social</span>
                </div>
                <div className="divide-y divide-border">
                  {topVideos.map((video) => (
                    <div
                      key={video.id}
                      className="grid grid-cols-[minmax(0,2fr)_repeat(4,auto)] gap-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/videos/${video.id}`}
                          className="truncate font-medium text-foreground hover:text-primary"
                        >
                          {video.title}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate">/{video.slug}</span>
                          <span className="hidden sm:inline">|</span>
                          <span className="hidden sm:inline">
                            Last visit {formatRelative(video.lastVisit)}
                          </span>
                        </div>
                      </div>
                      <span className="text-right font-semibold text-foreground">
                        {video.total}
                      </span>
                      <span className="text-right text-muted-foreground">
                        {video.ai}
                      </span>
                      <span className="text-right text-muted-foreground">
                        {video.search}
                      </span>
                      <span className="text-right text-muted-foreground">
                        {video.social}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  delta,
  footer,
}: {
  title: string;
  value: number;
  delta: ReactNode;
  footer: string;
}) {
  return (
    <Card className="border-border/50">
      <CardHeader className="p-4 sm:p-6">
        <CardDescription className="text-xs sm:text-sm">{title}</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-foreground sm:text-3xl">
            {value}
          </span>
          {delta}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{footer}</p>
      </CardContent>
    </Card>
  );
}
