import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRightIcon,
  GearSixIcon,
  ListBulletsIcon,
  PlusIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";
import { CrawlerStats } from "@/components/dashboard/crawler-stats";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  const { count: videosCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { count: publishedCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "published");

  const { count: draftCount } = await supabase
    .from("videos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "draft");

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
        existing.visit_count += 1;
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
      label: "Total videos",
      value: videosCount || 0,
      className: "text-foreground",
    },
    {
      label: "Published",
      value: publishedCount || 0,
      className: "text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Drafts",
      value: draftCount || 0,
      className: "text-amber-700 dark:text-amber-300",
    },
    {
      label: "AI bot visits",
      value: aiBotVisits,
      className: "text-primary",
    },
  ];

  const quickActions = [
    {
      href: "/dashboard/videos/new",
      title: "Import YouTube Video",
      description: "Create a hybrid page",
      icon: <PlusIcon className="h-5 w-5" />,
    },
    {
      href: "/dashboard/videos",
      title: "Manage Videos",
      description: "View all your pages",
      icon: <ListBulletsIcon className="h-5 w-5" />,
    },
    {
      href: "/dashboard/settings",
      title: "Settings",
      description: "Configure your profile",
      icon: <GearSixIcon className="h-5 w-5" />,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome back, {profile?.display_name || profile?.username || "there"}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Here&apos;s an overview of your Kimbo dashboard.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/70 bg-card/80 backdrop-blur">
            <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
              <CardDescription className="text-xs sm:text-sm">{stat.label}</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
              <p className={`text-2xl font-semibold tracking-tight sm:text-3xl ${stat.className}`}>
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="border-border/70 bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks to get you started.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 sm:space-y-3">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-3 rounded-xl border border-border bg-background/70 p-3 transition-colors hover:bg-accent hover:text-accent-foreground sm:p-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary sm:h-10 sm:w-10">
                    {action.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium sm:text-base">{action.title}</p>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {action.description}
                    </p>
                  </div>
                  <ArrowRightIcon className="size-4 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <CrawlerStats stats={crawlerStats} totalVisits={totalCrawlerVisits} />
      </div>

      {(videosCount || 0) > 0 ? (
        <Card className="border-border/70 bg-card/80 backdrop-blur">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div>
              <CardTitle>Recent Videos</CardTitle>
              <CardDescription>Your latest hybrid pages.</CardDescription>
            </div>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/dashboard/videos">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <RecentVideosList userId={user.id} />
          </CardContent>
        </Card>
      ) : (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-primary">Getting Started with Kimbo</CardTitle>
            <CardDescription>
              Follow these steps to make your first video discoverable by AI.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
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
                  description: "Decide what specific query the page should answer.",
                },
                {
                  step: 3,
                  title: "Refine the hybrid page",
                  description: "Edit transcript-backed sections until the answer is clear.",
                },
                {
                  step: 4,
                  title: "Publish and track visibility",
                  description: "Make the page public and monitor crawler traffic over time.",
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {item.step}
                  </span>
                  <div className="text-sm">
                    <p className="font-medium">{item.title}</p>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Button asChild className="w-full sm:w-auto">
              <Link href="/dashboard/videos/new">
                <PlusIcon className="size-4" />
                Add your first video
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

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
    return <p className="text-sm text-muted-foreground">No videos yet. Add your first one.</p>;
  }

  return (
    <div className="space-y-2 sm:space-y-3">
      {videos.map((video) => (
        <Link
          key={video.id}
          href={`/dashboard/videos/${video.id}`}
          className="flex items-center gap-3 rounded-xl border border-border bg-background/70 p-3 transition-colors hover:bg-accent hover:text-accent-foreground sm:gap-4"
        >
          {video.thumbnail_url ? (
            <Image
              src={video.thumbnail_url}
              alt={video.title}
              className="h-16 w-28 shrink-0 rounded-xl object-cover"
              width={112}
              height={64}
            />
          ) : (
            <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-xl bg-muted">
              <VideoCameraIcon className="h-6 w-6 text-muted-foreground sm:h-8 sm:w-8" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium sm:text-base">{video.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Badge
                variant={
                  video.status === "published"
                    ? "default"
                    : video.status === "draft"
                      ? "secondary"
                      : "outline"
                }
                className={
                  video.status === "published"
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                    : video.status === "draft"
                      ? "border-amber-500/20 bg-amber-500/10 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                      : ""
                }
              >
                {video.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(video.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          <ArrowRightIcon className="h-4 w-4 shrink-0 text-muted-foreground sm:h-5 sm:w-5" />
        </Link>
      ))}
    </div>
  );
}
