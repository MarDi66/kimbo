import type { ComponentType } from "react";
import {
  BirdIcon,
  BookOpenIcon,
  BrainIcon,
  BriefcaseIcon,
  ChartBarIcon,
  ChatCircleDotsIcon,
  GlobeHemisphereWestIcon,
  MagnifyingGlassIcon,
  RobotIcon,
  SmileyIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CrawlerStat {
  bot_name: string;
  visit_count: number;
  last_visit: string;
}

interface CrawlerStatsProps {
  stats: CrawlerStat[];
  totalVisits: number;
}

const BOT_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  ChatGPT: RobotIcon,
  GPTBot: RobotIcon,
  Claude: BrainIcon,
  Anthropic: BrainIcon,
  Perplexity: MagnifyingGlassIcon,
  PerplexityBot: MagnifyingGlassIcon,
  Googlebot: GlobeHemisphereWestIcon,
  Bingbot: GlobeHemisphereWestIcon,
  "Google-Extended": GlobeHemisphereWestIcon,
  CCBot: BookOpenIcon,
  Cohere: RobotIcon,
  FacebookBot: UserIcon,
  Twitterbot: BirdIcon,
  Slackbot: ChatCircleDotsIcon,
  Discordbot: ChatCircleDotsIcon,
  LinkedInBot: BriefcaseIcon,
  WhatsApp: ChatCircleDotsIcon,
  TelegramBot: ChatCircleDotsIcon,
  DuckDuckBot: MagnifyingGlassIcon,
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

export function CrawlerStats({ stats, totalVisits }: CrawlerStatsProps) {
  const aiBotVisits = stats
    .filter((stat) => AI_BOTS.includes(stat.bot_name))
    .reduce((sum, stat) => sum + stat.visit_count, 0);

  const searchEngineVisits = stats
    .filter((stat) =>
      ["Googlebot", "Bingbot", "DuckDuckBot"].includes(stat.bot_name),
    )
    .reduce((sum, stat) => sum + stat.visit_count, 0);

  const socialVisits = stats
    .filter((stat) =>
      [
        "FacebookBot",
        "Twitterbot",
        "LinkedInBot",
        "Slackbot",
        "Discordbot",
        "WhatsApp",
        "TelegramBot",
      ].includes(stat.bot_name),
    )
    .reduce((sum, stat) => sum + stat.visit_count, 0);

  const formatDate = (dateString: string) => {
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
  };

  if (stats.length === 0) {
    return (
      <Card className="border-border/70 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle>
            Crawler activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <ChartBarIcon className="h-6 w-6 text-muted-foreground" weight="duotone" />
            </div>
            <p className="text-sm font-medium">No crawler activity yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Publish your hybrid pages to start tracking AI bot visits.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 bg-card/80 backdrop-blur">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ChartBarIcon className="size-5 text-primary" weight="duotone" />
          Crawler activity
        </CardTitle>
        <Badge variant="secondary">{totalVisits} total visits</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-background p-3 text-center">
            <div className="text-2xl font-bold text-primary">{aiBotVisits}</div>
            <div className="mt-1 text-xs text-muted-foreground">AI Bots</div>
          </div>
          <div className="rounded-xl border border-border bg-background p-3 text-center">
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {searchEngineVisits}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">Search</div>
          </div>
          <div className="rounded-xl border border-border bg-background p-3 text-center">
            <div className="text-2xl font-bold text-violet-600 dark:text-violet-400">
              {socialVisits}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">Social</div>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Recent activity</h4>
          <div className="space-y-2">
            {stats.slice(0, 6).map((stat) => {
              const Icon = BOT_ICONS[stat.bot_name] ?? GlobeHemisphereWestIcon;

              return (
                <div
                  key={stat.bot_name}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/70 p-3"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{stat.bot_name}</Badge>
                        {AI_BOTS.includes(stat.bot_name) ? (
                          <Badge className="border-primary/20 bg-primary/10 text-primary hover:bg-primary/10">
                            AI
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Last visit: {formatDate(stat.last_visit)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold">{stat.visit_count}</p>
                    <p className="text-xs text-muted-foreground">visits</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {stats.length > 6 ? (
          <p className="text-center text-sm text-muted-foreground">
            +{stats.length - 6} more bots
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
