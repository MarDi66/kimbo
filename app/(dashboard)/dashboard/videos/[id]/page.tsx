import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Video, HybridPage } from "@/types/database";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AtAGlanceEditor,
  ChecklistEditor,
  ChaptersEditor,
  FaqEditor,
  IntroductionEditor,
  TakeawaysEditor,
  StepsEditor,
  ToolsEditor,
  ConstraintsEditor,
  TroubleshootingEditor,
  VideoDetailsEditor,
  PublishToggle,
  TranscriptUpload,
} from "@/components/hybrid-page";
import { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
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

  const hybridPage = Array.isArray(video.hybrid_pages)
    ? video.hybrid_pages[0]
    : video.hybrid_pages;

  const publicUrl = profile?.username
    ? `/${profile.username}/${video.slug}`
    : null;

  const provider = video.video_provider || "youtube";
  const embedUrl =
    provider === "api_video"
      ? video.api_video_player_url || video.api_video_mp4_url || null
      : video.youtube_id
        ? `https://www.youtube.com/embed/${video.youtube_id}`
        : null;

  // Extract typed data from hybrid page
  const keyTakeaways = (hybridPage?.key_takeaways as string[]) || [];
  const keyOutcomes = (hybridPage?.key_outcomes as string[]) || [];
  const steps =
    (hybridPage?.steps as { title: string; description: string }[]) || [];
  const toolsMentioned =
    (hybridPage?.tools_mentioned as { name: string; url?: string }[]) || [];
  const constraints = (hybridPage?.constraints as string[]) || [];
  const troubleshooting =
    (hybridPage?.troubleshooting as { problem: string; fix: string }[]) || [];
  const finalChecklist = (hybridPage?.final_checklist as string[]) || [];
  const faq = (hybridPage?.faq as { question: string; answer: string }[]) || [];
  const chapters =
    (video.chapters as { start_seconds: number; title: string }[]) || [];
  const transcriptWordCount = video.transcript
    ? video.transcript.split(/\s+/).filter((word) => word.length > 0).length
    : 0;

  return (
    <div className="space-y-4 md:space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <Link
          href="/dashboard/videos"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Videos
        </Link>
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl wrap-break-word">
            {video.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground wrap-break-word">
            {video.target_question}
          </p>
        </div>
      </div>

      {/* Publish Status */}
      <PublishToggle
        videoId={video.id}
        currentStatus={video.status}
        hasIntroduction={!!hybridPage?.introduction}
        publicUrl={publicUrl}
      />

      {/* Video Preview */}
      <div className="grid gap-4">
        <div className="aspect-video overflow-hidden rounded-lg bg-muted sm:rounded-xl">
          {embedUrl ? (
            provider === "api_video" && embedUrl.includes(".mp4") ? (
              <video
                src={embedUrl}
                controls
                className="h-full w-full"
                poster={video.thumbnail_url || undefined}
              />
            ) : (
              <iframe
                src={embedUrl}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            )
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              Video preview unavailable
            </div>
          )}
        </div>
        <div className="space-y-3 lg:space-y-4">
          <div className="rounded-lg border border-border bg-card p-3 sm:p-4 sm:rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium text-foreground">Video Overview</h3>
              <span
                className={
                  video.status === "published"
                    ? "rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-600 dark:text-green-400"
                    : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                }
              >
                {video.status === "published" ? "Published" : "Draft"}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                <p className="text-xs text-muted-foreground">Provider</p>
                <p className="text-sm font-medium text-foreground">
                  {provider}
                </p>
              </div>
              <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                <p className="text-xs text-muted-foreground">Published</p>
                <p className="text-sm font-medium text-foreground">
                  {video.published_at
                    ? new Date(video.published_at).toLocaleDateString()
                    : "Not yet"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                <p className="text-xs text-muted-foreground">Slug</p>
                <p className="text-sm font-medium text-foreground">
                  {video.slug}
                </p>
              </div>
              <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2">
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="text-sm font-medium text-foreground">
                  {new Date(video.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Introduction</p>
                <p
                  className={
                    hybridPage?.introduction
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {hybridPage?.introduction ? "✓ Added" : "○ Missing"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Overview</p>
                <p
                  className={
                    hybridPage?.summary
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {hybridPage?.summary ? "✓ Added" : "○ Missing"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Chapters</p>
                <p
                  className={
                    chapters.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {chapters.length > 0
                    ? `✓ ${chapters.length} items`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Transcript</p>
                <p
                  className={
                    video.transcript
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {video.transcript
                    ? `✓ ${transcriptWordCount.toLocaleString()} words`
                    : "○ Missing"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Key Takeaways</p>
                <p
                  className={
                    keyTakeaways.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {keyTakeaways.length > 0
                    ? `✓ ${keyTakeaways.length} items`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Key Outcomes</p>
                <p
                  className={
                    keyOutcomes.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {keyOutcomes.length > 0
                    ? `✓ ${keyOutcomes.length} items`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Steps</p>
                <p
                  className={
                    steps.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {steps.length > 0 ? `✓ ${steps.length} steps` : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Troubleshooting</p>
                <p
                  className={
                    troubleshooting.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {troubleshooting.length > 0
                    ? `✓ ${troubleshooting.length} items`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Checklist</p>
                <p
                  className={
                    finalChecklist.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {finalChecklist.length > 0
                    ? `✓ ${finalChecklist.length} items`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Notes</p>
                <p
                  className={
                    constraints.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {constraints.length > 0
                    ? `✓ ${constraints.length} notes`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">Tools</p>
                <p
                  className={
                    toolsMentioned.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {toolsMentioned.length > 0
                    ? `✓ ${toolsMentioned.length} tools`
                    : "○ None"}
                </p>
              </div>
              <div className="rounded-md border border-border/60 px-3 py-2">
                <p className="text-xs text-muted-foreground">FAQ</p>
                <p
                  className={
                    faq.length > 0
                      ? "text-sm font-medium text-green-600 dark:text-green-400"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {faq.length > 0 ? `✓ ${faq.length} items` : "○ None"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Editor */}
      <div className="rounded-lg border border-border bg-card sm:rounded-xl">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="w-full flex-wrap justify-start gap-2 rounded-none bg-transparent p-0 px-2 sm:gap-4 sm:px-4">
            <TabsTrigger
              value="content"
              className="relative whitespace-nowrap rounded-none border-b-2 border-transparent bg-transparent px-3 text-sm font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none sm:px-4 sm:text-base"
            >
              Content
            </TabsTrigger>
            <TabsTrigger
              value="structure"
              className="relative whitespace-nowrap rounded-none border-b-2 border-transparent bg-transparent px-3 text-sm font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none sm:px-4 sm:text-base"
            >
              Structure
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="relative whitespace-nowrap rounded-none border-b-2 border-transparent bg-transparent px-3 text-sm font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none sm:px-4 sm:text-base"
            >
              Settings
            </TabsTrigger>
          </TabsList>

          <div className="p-4 sm:p-6">
            <TabsContent value="content" className="mt-0">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="intro">
                  <AccordionTrigger>Introduction</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <IntroductionEditor
                        videoId={video.id}
                        initialData={{
                          introduction: hybridPage?.introduction || null,
                          meta_title: hybridPage?.meta_title || null,
                          meta_description: hybridPage?.meta_description || null,
                        }}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="takeaways">
                  <AccordionTrigger>Takeaways</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <TakeawaysEditor
                        videoId={video.id}
                        initialTakeaways={keyTakeaways}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="steps">
                  <AccordionTrigger>Steps</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <StepsEditor videoId={video.id} initialSteps={steps} />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="troubleshooting">
                  <AccordionTrigger>Troubleshooting</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <TroubleshootingEditor
                        videoId={video.id}
                        initialItems={troubleshooting}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="checklist">
                  <AccordionTrigger>Checklist</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <ChecklistEditor
                        videoId={video.id}
                        initialChecklist={finalChecklist}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="tools">
                  <AccordionTrigger>Tools</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <ToolsEditor
                        videoId={video.id}
                        initialTools={toolsMentioned}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="notes">
                  <AccordionTrigger>Notes</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <ConstraintsEditor
                        videoId={video.id}
                        initialConstraints={constraints}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="faq">
                  <AccordionTrigger>FAQ</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <FaqEditor videoId={video.id} initialFaq={faq} />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="transcript">
                  <AccordionTrigger>Transcript</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <TranscriptUpload
                        videoId={video.id}
                        transcript={video.transcript}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>

            <TabsContent value="structure" className="mt-0">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="overview">
                  <AccordionTrigger>Overview</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <AtAGlanceEditor
                        videoId={video.id}
                        initialData={{
                          summary: hybridPage?.summary || null,
                          who_its_for: hybridPage?.who_its_for || null,
                          time_required_minutes:
                            hybridPage?.time_required_minutes ?? null,
                          key_outcomes: keyOutcomes,
                        }}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="chapters">
                  <AccordionTrigger>Chapters</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <ChaptersEditor
                        videoId={video.id}
                        initialChapters={chapters}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>

            <TabsContent value="settings" className="mt-0">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="details">
                  <AccordionTrigger>Details</AccordionTrigger>
                  <AccordionContent>
                    <section className="space-y-4">
                      <VideoDetailsEditor
                        videoId={video.id}
                        initialData={{
                          title: video.title,
                          description: video.description,
                          target_question: video.target_question,
                        }}
                      />
                    </section>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
