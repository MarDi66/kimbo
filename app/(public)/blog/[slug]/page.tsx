import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import {
  getBlogPost,
  getBlogSlugs,
  extractFAQs,
  extractHowToSteps,
} from "@/lib/blog";
import { blogMdxComponents } from "@/components/blog/mdx-components";
import { BlogCta } from "@/components/blog/blog-cta";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";

type Params = Promise<{ slug: string }>;

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export function generateStaticParams() {
  return getBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  const { frontmatter } = post;
  const canonicalUrl = `${baseUrl}/blog/${slug}`;

  return {
    title: frontmatter.title,
    description: frontmatter.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: frontmatter.title,
      description: frontmatter.description,
      url: canonicalUrl,
      siteName: "Kimbo",
      type: "article",
      publishedTime: frontmatter.publishedAt,
      ...(frontmatter.updatedAt
        ? { modifiedTime: frontmatter.updatedAt }
        : {}),
      authors: [frontmatter.author],
      ...(frontmatter.image
        ? {
            images: [
              {
                url: frontmatter.image,
                width: 1200,
                height: 630,
                alt: frontmatter.imageAlt || frontmatter.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: frontmatter.title,
      description: frontmatter.description,
      ...(frontmatter.image ? { images: [frontmatter.image] } : {}),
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
}

export default async function BlogPostPage({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const { frontmatter, content, readingTime } = post;
  const canonicalUrl = `${baseUrl}/blog/${slug}`;
  const publishedDate = new Date(frontmatter.publishedAt);
  const updatedDate = frontmatter.updatedAt
    ? new Date(frontmatter.updatedAt)
    : null;

  const faqs = extractFAQs(content);
  const howTo = extractHowToSteps(content);

  const jsonLdGraph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${canonicalUrl}#article`,
      headline: frontmatter.title,
      description: frontmatter.description,
      url: canonicalUrl,
      datePublished: frontmatter.publishedAt,
      ...(frontmatter.updatedAt
        ? { dateModified: frontmatter.updatedAt }
        : {}),
      author: {
        "@type": "Person",
        name: frontmatter.author,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: "Kimbo",
        logo: {
          "@type": "ImageObject",
          url: `${baseUrl}/kimbo_logo.webp`,
        },
      },
      ...(frontmatter.image
        ? {
            image: {
              "@type": "ImageObject",
              url: frontmatter.image,
              width: 1200,
              height: 630,
            },
          }
        : {}),
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": canonicalUrl,
      },
      isPartOf: {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
      },
      inLanguage: "en",
      ...(frontmatter.tags
        ? { keywords: frontmatter.tags.join(", ") }
        : {}),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: baseUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Blog",
          item: `${baseUrl}/blog`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: frontmatter.title,
          item: canonicalUrl,
        },
      ],
    },
  ];

  if (faqs.length > 0) {
    jsonLdGraph.push({
      "@type": "FAQPage",
      "@id": `${canonicalUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  if (howTo) {
    jsonLdGraph.push({
      "@type": "HowTo",
      "@id": `${canonicalUrl}#howto`,
      name: howTo.name,
      step: howTo.steps.map((step, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": jsonLdGraph,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:pb-12 sm:pt-24">
        <header className="mb-10">
          {frontmatter.tags && frontmatter.tags.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {frontmatter.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            {frontmatter.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {frontmatter.description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <UserIcon className="size-3.5" />
              {frontmatter.author}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="size-3.5" />
              <time dateTime={frontmatter.publishedAt}>
                {publishedDate.toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
            </span>
            <span className="flex items-center gap-1.5">
              <ClockIcon className="size-3.5" />
              {readingTime} min read
            </span>
            {updatedDate && (
              <span className="text-xs">
                (Updated{" "}
                <time dateTime={frontmatter.updatedAt}>
                  {updatedDate.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
                )
              </span>
            )}
          </div>

          {frontmatter.image && (
            <div className="relative mt-8 aspect-2/1 overflow-hidden rounded-xl border border-border">
              <Image
                src={frontmatter.image}
                alt={frontmatter.imageAlt || frontmatter.title}
                fill
                className="object-cover"
                priority
              />
            </div>
          )}
        </header>

        <section className="border-t border-border pt-10">
          <MDXRemote
            source={content}
            components={blogMdxComponents}
            options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
          />
        </section>

        <BlogCta />

        <footer className="mt-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80"
          >
            <ArrowLeftIcon className="size-3.5" weight="bold" />
            All posts
          </Link>
        </footer>
      </article>
    </>
  );
}
