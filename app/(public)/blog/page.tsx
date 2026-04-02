import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getAllBlogPosts } from "@/lib/blog";
import { Card, CardContent } from "@/components/ui/card";
import { PencilSimpleLineIcon } from "@phosphor-icons/react/ssr";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Learn about AI search optimization, generative engine optimization (GEO), and how to make your video content discoverable by AI.",
  alternates: {
    canonical: `${baseUrl}/blog`,
  },
  openGraph: {
    title: "Blog",
    description:
      "Learn about AI search optimization, generative engine optimization (GEO), and how to make your video content discoverable by AI.",
    url: `${baseUrl}/blog`,
    siteName: "Kimbo",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function BlogPage() {
  const posts = getAllBlogPosts();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${baseUrl}/blog`,
    url: `${baseUrl}/blog`,
    name: "Blog",
    description:
      "Learn about AI search optimization, generative engine optimization (GEO), and how to make your video content discoverable by AI.",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
    },
    ...(posts.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: posts.length,
            itemListElement: posts.map((post, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${baseUrl}/blog/${post.slug}`,
              name: post.frontmatter.title,
            })),
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:pb-12 sm:pt-24">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Blog
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Insights on AI search optimization, GEO, and video discoverability.
          </p>
        </header>

        {posts.length === 0 ? (
          <section className="mt-10 rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
            <PencilSimpleLineIcon className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold">No posts yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Blog posts will appear here once published.
            </p>
          </section>
        ) : (
          <section className="mt-6 grid gap-6 sm:grid-cols-2">
            {posts.map((post) => (
              <Card
                key={post.slug}
                className="overflow-hidden border-border/70 bg-card/80 backdrop-blur"
              >
                <Link href={`/blog/${post.slug}`} className="block">
                  {post.frontmatter.image && (
                    <div className="relative aspect-2/1 bg-muted">
                      <Image
                        src={post.frontmatter.image}
                        alt={post.frontmatter.imageAlt || post.frontmatter.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <CardContent className="gap-2 p-5 space-y-4">
                    {post.frontmatter.tags && post.frontmatter.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {post.frontmatter.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <h2 className="text-lg font-semibold tracking-tight">
                      {post.frontmatter.title}
                    </h2>
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {post.frontmatter.description}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{post.frontmatter.author}</span>
                      <span>&middot;</span>
                      <time dateTime={post.frontmatter.publishedAt}>
                        {new Date(
                          post.frontmatter.publishedAt,
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                      <span>&middot;</span>
                      <span>{post.readingTime} min read</span>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
