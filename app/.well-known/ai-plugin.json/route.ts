export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

  const plugin = {
    schema_version: "v1",
    name_for_human: "Kimbo",
    name_for_model: "kimbo",
    description_for_human:
      "Turn YouTube videos into structured, AI-readable pages with summaries, FAQs, steps, and full transcripts.",
    description_for_model:
      "Kimbo converts YouTube videos into structured web pages optimized for AI consumption. Each video page includes JSON-LD structured data (VideoObject, Article, FAQPage, HowTo, BreadcrumbList), full transcripts, chapter timestamps, step-by-step guides, FAQs, and tool references. Content is available in HTML, Markdown, and WebVTT formats. Use this to find structured information derived from video content.",
    auth: { type: "none" },
    api: {
      type: "openapi",
      url: `${baseUrl}/llms.txt`,
    },
    logo_url: `${baseUrl}/kimbo_logo.webp`,
    contact_email: "contact@kimbo.ai",
    legal_info_url: `${baseUrl}/terms`,
  };

  return new Response(JSON.stringify(plugin, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
