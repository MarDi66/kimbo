import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <div className="border-border/50">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-lg">YouTube</div>
          {connection ? <span>Connected</span> : null}
        </div>
        <div>
          Connect your YouTube account to import videos and captions.
        </div>
      </div>
      <div className="space-y-4">
        {connection ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="text-foreground">
              Channel:{" "}
              <span className="badge font-medium">
                {connection.channel_title || "YouTube Channel"}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Once connected, you&apos;ll be able to choose from your YouTube videos.
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          {connection ? (
            <>
              <button className="btn w-full sm:w-auto">
                <Link href="/api/youtube/connect?next=/dashboard/settings">
                  Reconnect YouTube
                </Link>
              </button>
              <form action="/api/youtube/disconnect" method="post">
                <button
                  type="submit"
                  className="btn w-full sm:w-auto"
                >
                  Disconnect
                </button>
              </form>
            </>
          ) : (
            <button className="btn w-full sm:w-auto">
              <Link href="/api/youtube/connect?next=/dashboard/settings">
                Connect YouTube
              </Link>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
