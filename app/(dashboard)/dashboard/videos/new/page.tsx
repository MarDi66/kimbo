import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAiQuotaSnapshot } from "@/lib/billing/ai-usage";
import { YoutubeVideoPicker } from "@/components/videos/youtube-video-picker";
import { YoutubeUrlImport } from "@/components/videos/youtube-url-import";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Add New Video",
};

export default async function NewVideoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: youtubeAccount } = await supabase
    .from("youtube_accounts")
    .select("id, channel_id, channel_title, scopes")
    .eq("user_id", user.id)
    .maybeSingle<{
      id: string;
      channel_id: string | null;
      channel_title: string | null;
      scopes: string[];
    }>();

  const aiQuota = await getAiQuotaSnapshot(user.id).catch((error) => {
    console.error("Failed to load AI quota on import page:", error);
    return null;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Add New Video</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Import a YouTube video into your dashboard.
          </p>
        </div>
        <Link
          href="/dashboard/videos"
          className={buttonVariants({ variant: "outline" })}
        >
          Back to Videos
        </Link>
      </div>

      <YoutubeUrlImport
        aiCreditsRemaining={aiQuota?.creditsRemaining ?? null}
        aiCreditsLimit={aiQuota?.creditsLimit ?? null}
      />

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or import from your channel
          </span>
        </div>
      </div>

      {!youtubeAccount ? (
        <Card className="border-border/70 bg-card/80 backdrop-blur">
          <CardHeader className="space-y-2">
            <CardTitle>Connect YouTube</CardTitle>
            <p className="text-sm text-muted-foreground">
              Connect your YouTube account to browse and import your own videos with full caption access.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/api/youtube/connect?next=/dashboard/videos/new"
              className={cn(buttonVariants(), "w-full sm:w-auto")}
            >
              Connect YouTube
            </Link>
            <Link
              href="/dashboard/settings"
              className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}
            >
              Go to Settings
            </Link>
          </CardContent>
        </Card>
      ) : (
        <YoutubeVideoPicker
          channelTitle={youtubeAccount.channel_title}
          aiCreditsRemaining={aiQuota?.creditsRemaining ?? null}
          aiCreditsLimit={aiQuota?.creditsLimit ?? null}
          aiPeriodEnd={aiQuota?.periodEnd ?? null}
        />
      )}
    </div>
  );
}
