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
import { ChevronRight, List, Plus, Settings, Video } from "lucide-react";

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
      title: "Import YouTube Video",
      description: "Create a hybrid page",
      icon: (
        <Plus className="h-5 w-5" />
      ),
    },
    {
      href: "/dashboard/videos",
      title: "Manage Videos",
      description: "View all your pages",
      icon: (
        <List className="h-5 w-5" />
      ),
    },
    {
      href: "/dashboard/settings",
      title: "Settings",
      description: "Configure your profile",
      icon: (
        <Settings className="h-5 w-5" />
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
                  title: "Connect YouTube",
                  description: "Link your channel and import a video.",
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
                <Plus className="mr-2 h-4 w-4" />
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
    .overrideTypes<RecentVideo[]>();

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
              <Video className="h-6 w-6 text-muted-foreground sm:h-8 sm:w-8" />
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
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground sm:h-5 sm:w-5" />
        </Link>
      ))}
    </div>
  );
}
