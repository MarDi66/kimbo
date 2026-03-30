import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAiQuotaSnapshot } from "@/lib/billing/ai-usage";
import { YoutubeUrlImport } from "@/components/videos/youtube-url-import";
import { buttonVariants } from "@/components/ui/button";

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
            Import a public YouTube video into your dashboard using its URL.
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
    </div>
  );
}
