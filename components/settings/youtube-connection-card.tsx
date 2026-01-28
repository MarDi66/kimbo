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
    <Card className="border-border/50">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">YouTube</CardTitle>
          {connection ? <Badge variant="secondary">Connected</Badge> : null}
        </div>
        <CardDescription>
          Connect your YouTube account to import videos and captions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {connection ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="text-foreground">
              Channel:{" "}
              <span className="font-medium">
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
              <Button asChild className="w-full sm:w-auto">
                <Link href="/api/youtube/connect?next=/dashboard/settings">
                  Reconnect YouTube
                </Link>
              </Button>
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
            <Button asChild className="w-full sm:w-auto">
              <Link href="/api/youtube/connect?next=/dashboard/settings">
                Connect YouTube
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
