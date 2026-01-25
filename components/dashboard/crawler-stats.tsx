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

const BOT_ICONS: Record<string, string> = {
  ChatGPT: "🤖",
  GPTBot: "🤖",
  Claude: "🧠",
  Anthropic: "🧠",
  Perplexity: "🔍",
  PerplexityBot: "🔍",
  Googlebot: "🔎",
  Bingbot: "🔎",
  "Google-Extended": "🔎",
  CCBot: "📚",
  Cohere: "🤖",
  FacebookBot: "👤",
  Twitterbot: "🐦",
  Slackbot: "💬",
  Discordbot: "💬",
  LinkedInBot: "💼",
  WhatsApp: "💬",
  TelegramBot: "💬",
  DuckDuckBot: "🦆",
  default: "🌐",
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
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <svg
              className="h-5 w-5 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            Crawler Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <svg
                className="h-6 w-6 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-foreground">
              No crawler activity yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Publish your hybrid pages to start tracking AI bot visits
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <svg
              className="h-5 w-5 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            Crawler Activity
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            {totalVisits} total visits
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <div className="text-2xl font-bold text-primary">{aiBotVisits}</div>
            <div className="mt-1 text-xs text-muted-foreground">AI Bots</div>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {searchEngineVisits}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Search Engines
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-3 text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {socialVisits}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">Social</div>
          </div>
        </div>

        {/* Bot List */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">
            Recent Activity
          </h4>
          <div className="space-y-2">
            {stats.slice(0, 6).map((stat) => (
              <div
                key={stat.bot_name}
                className="flex items-center justify-between rounded-lg border border-border bg-card/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">
                    {BOT_ICONS[stat.bot_name] || BOT_ICONS.default}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {stat.bot_name}
                      </span>
                      {AI_BOTS.includes(stat.bot_name) && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          AI
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Last visit: {formatDate(stat.last_visit)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-semibold text-foreground">
                    {stat.visit_count}
                  </span>
                  <span className="ml-1 text-xs text-muted-foreground">
                    visits
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {stats.length > 6 && (
          <p className="text-center text-sm text-muted-foreground">
            +{stats.length - 6} more bots
          </p>
        )}
      </CardContent>
    </Card>
  );
}
