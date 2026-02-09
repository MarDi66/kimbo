import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { YoutubeVideoPicker } from "@/components/videos/youtube-video-picker";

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Add New Video</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Import a YouTube video into your dashboard
          </p>
        </div>
        <button className="btn">
          <Link href="/dashboard/videos">Back to Videos</Link>
        </button>
      </div>

      {!youtubeAccount ? (
        <div className="border-border/50">
          <div>
            <div>Connect YouTube</div>
            <div>
              Connect your YouTube account to import your videos and captions.
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button className="btn w-full sm:w-auto">
              <Link href="/api/youtube/connect?next=/dashboard/videos/new">
                Connect YouTube
              </Link>
            </button>
            <button className="btn w-full sm:w-auto">
              <Link href="/dashboard/settings">Go to Settings</Link>
            </button>
          </div>
        </div>
      ) : (
        <YoutubeVideoPicker channelTitle={youtubeAccount.channel_title} />
      )}
    </div>
  );
}
