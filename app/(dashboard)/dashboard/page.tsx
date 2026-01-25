import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CrawlerStats } from "@/components/dashboard/crawler-stats";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  // Fetch user's videos count
  const { count: videosCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  // Fetch published videos count
  const { count: publishedCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "published");

  // Fetch draft videos count
  const { count: draftCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "draft");

  // Fetch crawler stats - aggregate by bot_name
  const { data: crawlerData } = await supabase
    .from("crawler_logs")
    .select(
      `
      bot_name,
      timestamp,
      videos!inner(user_id)
    `,
    )
    .eq("videos.user_id", user.id)
    .order("timestamp", { ascending: false });

  // Process crawler data into stats
  const crawlerStatsMap = new Map<
    string,
    { bot_name: string; visit_count: number; last_visit: string }
  >();

  type CrawlerLogRow = { bot_name: string | null; timestamp: string };

  if (crawlerData) {
    for (const log of crawlerData as CrawlerLogRow[]) {
      const botName = log.bot_name || "Unknown";
      const existing = crawlerStatsMap.get(botName);
      if (existing) {
        existing.visit_count++;
      } else {
        crawlerStatsMap.set(botName, {
          bot_name: botName,
          visit_count: 1,
          last_visit: log.timestamp,
        });
      }
    }
  }

  const crawlerStats = Array.from(crawlerStatsMap.values()).sort(
    (a, b) => b.visit_count - a.visit_count,
  );
  const totalCrawlerVisits = crawlerStats.reduce(
    (sum, stat) => sum + stat.visit_count,
    0,
  );

  // Calculate AI bot visits specifically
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
  const aiBotVisits = crawlerStats
    .filter((stat) => AI_BOTS.includes(stat.bot_name))
    .reduce((sum, stat) => sum + stat.visit_count, 0);

  const stats = [
    {
      label: "Total Videos",
      value: videosCount || 0,
      className: "text-foreground",
    },
    {
      label: "Published",
      value: publishedCount || 0,
      className: "text-green-600 dark:text-green-400",
    },
    {
      label: "Drafts",
      value: draftCount || 0,
      className: "text-yellow-600 dark:text-yellow-400",
    },
    {
      label: "AI Bot Visits",
      value: aiBotVisits,
      className: "text-primary",
    },
  ];

  const quickActions = [
    {
      href: "/dashboard/videos/new",
      title: "Add New Video",
      description: "Create a hybrid page",
      icon: (
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 4.5v15m7.5-7.5h-15"
          />
        </svg>
      ),
    },
    {
      href: "/dashboard/videos",
      title: "Manage Videos",
      description: "View all your pages",
      icon: (
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"
          />
        </svg>
      ),
    },
    {
      href: "/dashboard/settings",
      title: "Settings",
      description: "Configure your profile",
      icon: (
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          Welcome back, {profile?.display_name || profile?.username || "there"}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Here&apos;s an overview of your Kimbo dashboard.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/50">
            <CardHeader className="pb-2 p-3 sm:p-6 sm:pb-2">
              <CardDescription className="text-xs sm:text-sm">
                {stat.label}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
              <p className={`text-2xl font-bold ${stat.className} sm:text-3xl`}>
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <Card className="border-border/50">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg sm:text-xl">Quick Actions</CardTitle>
            <CardDescription className="text-sm">
              Common tasks to get you started
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <div className="space-y-2 sm:space-y-3">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-lg border border-border/50 p-3 transition-colors hover:bg-accent sm:p-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-10 sm:w-10">
                    {action.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors sm:text-base">
                      {action.title}
                    </p>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {action.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Crawler Stats */}
        <CrawlerStats stats={crawlerStats} totalVisits={totalCrawlerVisits} />
      </div>

      {/* Recent Videos */}
      {(videosCount || 0) > 0 && (
        <Card className="border-border/50">
          <CardHeader className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <CardTitle className="text-lg sm:text-xl">
                Recent Videos
              </CardTitle>
              <CardDescription className="text-sm">
                Your latest hybrid pages
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="w-full sm:w-auto"
            >
              <Link href="/dashboard/videos">View All</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <RecentVideosList userId={user.id} />
          </CardContent>
        </Card>
      )}

      {/* Getting Started Guide */}
      {(videosCount || 0) === 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-lg text-primary sm:text-xl">
              Getting Started with Kimbo
            </CardTitle>
            <CardDescription className="text-sm">
              Follow these steps to make your first video discoverable by AI
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            <ol className="space-y-4">
              {[
                {
                  step: 1,
                  title: "Add your YouTube video",
                  description: "Paste the URL and we'll extract the metadata.",
                },
                {
                  step: 2,
                  title: "Define the target question",
                  description: "What specific question does your video answer?",
                },
                {
                  step: 3,
                  title: "Add your content",
                  description:
                    "Write an introduction, key takeaways, and steps.",
                },
                {
                  step: 4,
                  title: "Publish your Hybrid Page",
                  description: "Make it live and discoverable by AI bots.",
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-2 sm:gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {item.step}
                  </span>
                  <span className="text-xs sm:text-sm">
                    <strong className="text-foreground">{item.title}</strong>
                    <span className="text-muted-foreground">
                      {" "}
                      — {item.description}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <Button className="mt-4 w-full sm:mt-6 sm:w-auto" asChild>
              <Link href="/dashboard/videos/new">
                <svg
                  className="mr-2 h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
                Add Your First Video
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Server component for recent videos list
async function RecentVideosList({ userId }: { userId: string }) {
  const supabase = await createClient();

  type RecentVideo = {
    id: string;
    title: string;
    slug: string;
    status: string;
    thumbnail_url: string | null;
    created_at: string;
  };

  const { data: videos } = await supabase
    .from("videos")
    .select("id, title, slug, status, thumbnail_url, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5)
    .returns<RecentVideo[]>();

  if (!videos || videos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No videos yet. Add your first one!
      </p>
    );
  }

  return (
    <div className="space-y-2 sm:space-y-3">
      {videos.map((video) => (
        <Link
          key={video.id}
          href={`/dashboard/videos/${video.id}`}
          className="flex items-center gap-3 rounded-lg border border-border/50 p-3 transition-colors hover:bg-accent sm:gap-4"
        >
          {video.thumbnail_url ? (
            <Image
              src={video.thumbnail_url}
              alt={video.title}
              className="h-16 w-28 shrink-0 rounded-md object-cover"
              width={112}
              height={64}
            />
          ) : (
            <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-md bg-muted">
              <svg
                className="h-6 w-6 text-muted-foreground sm:h-8 sm:w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground sm:text-base">
              {video.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                  video.status === "published"
                    ? "bg-green-500/10 text-green-600 dark:text-green-400"
                    : video.status === "draft"
                      ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {video.status}
              </span>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {new Date(video.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
          <svg
            className="h-4 w-4 shrink-0 text-muted-foreground sm:h-5 sm:w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </Link>
      ))}
    </div>
  );
}
