import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video, HybridPage } from "@/types/database";

export const metadata = {
  title: "Edit Video",
};

interface VideoEditPageProps {
  params: Promise<{ id: string }>;
}

export default async function VideoEditPage({ params }: VideoEditPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: video, error } = await supabase
    .from("videos")
    .select("*, hybrid_pages(*)")
    .eq("id", id)
    .eq("user_id", user.id)
    .single<Video & { hybrid_pages: HybridPage[] | null }>();

  if (error || !video) {
    notFound();
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single<Pick<Profile, "username">>();

  const publicUrl = profile?.username
    ? `/${profile.username}/${video.slug}`
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/dashboard/videos"
            className="mb-2 inline-flex items-center text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <svg
              className="mr-1 h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Videos
          </Link>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
            {video.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {video.target_question}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              video.status === "published"
                ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                : video.status === "draft"
                  ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                  : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            {video.status}
          </span>
          {video.status === "published" && publicUrl && (
            <Link
              href={publicUrl}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              View Page
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </Link>
          )}
        </div>
      </div>

      {/* Video Preview */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="aspect-video overflow-hidden rounded-xl bg-zinc-900">
            <iframe
              src={`https://www.youtube.com/embed/${video.youtube_id}`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="font-medium text-zinc-900 dark:text-white">
              Video Details
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-zinc-500 dark:text-zinc-400">YouTube ID</dt>
                <dd className="font-mono text-zinc-900 dark:text-white">
                  {video.youtube_id}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500 dark:text-zinc-400">Slug</dt>
                <dd className="font-mono text-zinc-900 dark:text-white">
                  {video.slug}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500 dark:text-zinc-400">Created</dt>
                <dd className="text-zinc-900 dark:text-white">
                  {new Date(video.created_at).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </div>

          {publicUrl && (
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <h3 className="font-medium text-zinc-900 dark:text-white">
                Public URL
              </h3>
              <p className="mt-2 break-all font-mono text-sm text-blue-600 dark:text-blue-400">
                {publicUrl}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Content Sections */}
      <div className="space-y-6">
        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
            Description
          </h2>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            {video.description || "No description added yet."}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
            Transcript
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
            {video.transcript || "No transcript added yet."}
          </p>
        </div>

        {/* Hybrid Page Content */}
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 dark:border-blue-900 dark:bg-blue-950">
          <h2 className="text-lg font-semibold text-blue-900 dark:text-blue-100">
            Hybrid Page Content
          </h2>
          <p className="mt-2 text-sm text-blue-800 dark:text-blue-200">
            This is where you&apos;ll configure the content for your AI-readable
            Hybrid Page. Edit functionality coming soon!
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-800 dark:bg-blue-900/50">
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Introduction
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                {video.hybrid_pages?.[0]?.introduction || "Not configured yet"}
              </p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-800 dark:bg-blue-900/50">
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Key Takeaways
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                {video.hybrid_pages?.[0]?.key_takeaways
                  ? "Configured"
                  : "Not configured yet"}
              </p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-800 dark:bg-blue-900/50">
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Steps
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                {video.hybrid_pages?.[0]?.steps
                  ? "Configured"
                  : "Not configured yet"}
              </p>
            </div>
            <div className="rounded-lg border border-blue-200 bg-white p-4 dark:border-blue-800 dark:bg-blue-900/50">
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Tools & Resources
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                {video.hybrid_pages?.[0]?.tools_mentioned
                  ? "Configured"
                  : "Not configured yet"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
