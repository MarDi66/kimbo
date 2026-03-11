import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type YoutubeConnection = {
  channel_id: string | null;
  channel_title: string | null;
  scopes: string[] | null;
};

export function YoutubeConnectionCard({
  connection,
}: {
  connection: YoutubeConnection | null;
}) {
  return (
    <Card className="border-border/70 bg-card/80 backdrop-blur">
      <CardHeader className="gap-4 sm:gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>YouTube</CardTitle>
            {connection ? (
              <span className="badge badge-success badge-soft">Connected</span>
            ) : null}
          </div>
          <div className="text-base-content/70">
            Connect your YouTube account to import videos and captions.
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4">
          {connection ? (
            <div className="space-y-2 text-sm text-base-content/70">
              <p className="text-base-content">
                Channel:{" "}
                <span className="badge font-medium">
                  {connection.channel_title || "YouTube Channel"}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-sm text-base-content/70">
              Once connected, you&apos;ll be able to choose from your YouTube videos.
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            {connection ? (
              <>
                <Link
                  href="/api/youtube/connect?next=/dashboard/settings"
                  className={cn(buttonVariants(), "w-full sm:w-auto")}
                >
                  Reconnect YouTube
                </Link>
                <form action="/api/youtube/disconnect" method="post">
                  <Button
                    type="submit"
                    variant="outline"
                    className="w-full sm:w-auto"
                  >
                    Disconnect
                  </Button>
                </form>
              </>
            ) : (
              <Link
                href="/api/youtube/connect?next=/dashboard/settings"
                className={cn(buttonVariants(), "w-full sm:w-auto")}
              >
                Connect YouTube
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
