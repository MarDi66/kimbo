import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogFrontmatter = {
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  tags?: string[];
  image?: string;
  imageAlt?: string;
};

export type FAQItem = {
  question: string;
  answer: string;
};

export type HowToData = {
  name: string;
  steps: { name: string; text: string }[];
};

export type BlogPost = {
  slug: string;
  frontmatter: BlogFrontmatter;
  content: string;
  readingTime: number;
};

export type BlogPostMeta = {
  slug: string;
  frontmatter: BlogFrontmatter;
  readingTime: number;
};

const WORDS_PER_MINUTE = 230;

function estimateReadingTime(content: string): number {
  const text = content.replace(/---[\s\S]*?---/, "").replace(/[#*`\[\]()>|_~-]/g, "");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function getBlogSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];

  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.replace(/\.mdx$/, ""));
}

export function getBlogPost(slug: string): BlogPost | null {
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);

  return {
    slug,
    frontmatter: data as BlogFrontmatter,
    content,
    readingTime: estimateReadingTime(content),
  };
}

function stripMarkdownInline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1");
}

export function extractFAQs(content: string): FAQItem[] {
  const faqHeadingMatch = content.match(/^## .*(?:frequently asked questions|faq)/im);
  if (!faqHeadingMatch || faqHeadingMatch.index === undefined) return [];

  const afterHeading = content.slice(
    faqHeadingMatch.index + faqHeadingMatch[0].length,
  );
  const nextH2 = afterHeading.match(/^## /m);
  const faqSection =
    nextH2?.index !== undefined
      ? afterHeading.slice(0, nextH2.index)
      : afterHeading;

  return faqSection
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const lines = block.trim().split("\n");
      const question = lines[0].trim();
      const answer = stripMarkdownInline(
        lines
          .slice(1)
          .join("\n")
          .trim()
          .replace(/\n{2,}/g, " "),
      );
      return { question, answer };
    })
    .filter((item) => item.question && item.answer);
}

export function extractHowToSteps(content: string): HowToData | null {
  const sections = content.split(/^## /m).slice(1);

  for (const section of sections) {
    const lines = section.split("\n");
    const heading = lines[0].trim();
    const body = lines.slice(1).join("\n");

    const numberedH3s = [...body.matchAll(/^### \d+\.\s+(.+)$/gm)];
    if (numberedH3s.length < 3) continue;

    const parts = body.split(/^### \d+\.\s+.+$/m).slice(1);
    const steps = numberedH3s.map((match, i) => ({
      name: stripMarkdownInline(match[1].trim()),
      text: stripMarkdownInline(
        (parts[i] || "").trim().split("\n\n")[0].trim(),
      ),
    }));

    return { name: stripMarkdownInline(heading), steps };
  }

  return null;
}

export function getAllBlogPosts(): BlogPostMeta[] {
  const slugs = getBlogSlugs();

  return slugs
    .map((slug) => {
      const post = getBlogPost(slug);
      if (!post) return null;
      return { slug: post.slug, frontmatter: post.frontmatter, readingTime: post.readingTime };
    })
    .filter((post): post is BlogPostMeta => post !== null)
    .sort(
      (a, b) =>
        new Date(b.frontmatter.publishedAt).getTime() -
        new Date(a.frontmatter.publishedAt).getTime(),
    );
}
