import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const RESERVED_ROOT_SEGMENTS = new Set([
  "_next",
  "api",
  "dashboard",
  "login",
  "verify",
  "videos",
]);

const AI_CRAWLER_PATTERN =
  /(ChatGPT|GPTBot|Claude|Anthropic|Perplexity|PerplexityBot|OAI-SearchBot|cohere-ai|Google-Extended)/i;

function buildMarkdownRewritePath(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Explicit markdown endpoint: /:username/:slug.md
  const markdownMatch = pathname.match(/^\/([^/]+)\/([^/]+)\.md$/);
  if (markdownMatch) {
    const [, username, slug] = markdownMatch;
    if (!RESERVED_ROOT_SEGMENTS.has(username)) {
      return `/${username}/${slug}/markdown`;
    }
  }

  // Explicit captions endpoint: /:username/:slug.vtt
  const captionsMatch = pathname.match(/^\/([^/]+)\/([^/]+)\.vtt$/);
  if (captionsMatch) {
    const [, username, slug] = captionsMatch;
    if (!RESERVED_ROOT_SEGMENTS.has(username)) {
      return `/${username}/${slug}/captions`;
    }
  }

  // AI crawlers requesting human page should receive markdown directly.
  const userAgent = request.headers.get("user-agent") || "";
  const isAiCrawler = AI_CRAWLER_PATTERN.test(userAgent);
  if (!isAiCrawler) {
    return null;
  }

  const publicVideoMatch = pathname.match(/^\/([^/]+)\/([^/.]+)$/);
  if (!publicVideoMatch) {
    return null;
  }

  const [, username, slug] = publicVideoMatch;
  if (RESERVED_ROOT_SEGMENTS.has(username)) {
    return null;
  }

  return `/${username}/${slug}/markdown`;
}

function isRedirectResponse(response: NextResponse) {
  return response.status >= 300 && response.status < 400;
}

export async function proxy(request: NextRequest) {
  const sessionResponse = await updateSession(request);

  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    isRedirectResponse(sessionResponse)
  ) {
    return sessionResponse;
  }

  const rewritePath = buildMarkdownRewritePath(request);
  if (!rewritePath) {
    return sessionResponse;
  }

  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = rewritePath;

  const rewriteResponse = NextResponse.rewrite(rewriteUrl);

  for (const cookie of sessionResponse.cookies.getAll()) {
    rewriteResponse.cookies.set(cookie);
  }

  return rewriteResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
