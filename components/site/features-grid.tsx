"use client";

import {
  CodeIcon,
  EyeIcon,
  RobotIcon,
  SparkleIcon,
  StackIcon,
  TextAlignLeftIcon,
} from "@phosphor-icons/react";
import { AnimatedIconBadge } from "@/components/site/animated-icon-badge";

const features = [
  {
    icon: StackIcon,
    title: "Structured sections",
    description:
      "Summaries, key takeaways, step-by-step guides, FAQs, checklists, tools, and troubleshooting — all generated from your video.",
  },
  {
    icon: CodeIcon,
    title: "Schema.org markup",
    description:
      "Every page includes JSON-LD structured data (VideoObject, HowTo, FAQPage) so search engines understand your content.",
  },
  {
    icon: RobotIcon,
    title: "Built for AI crawlers",
    description:
      "Pages are optimized for GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and other LLM crawlers.",
  },
  {
    icon: TextAlignLeftIcon,
    title: "Full transcript",
    description:
      "Upload or auto-import captions. The transcript is parsed, indexed, and available as a citable source for AI.",
  },
  {
    icon: SparkleIcon,
    title: "AI-powered editing",
    description:
      "Refine any section with natural language prompts. Ask AI to rewrite, shorten, expand, or reformat your content.",
  },
  {
    icon: EyeIcon,
    title: "Crawler analytics",
    description:
      "Track visits from AI bots over time. See which pages get crawled most and how often they're re-indexed.",
  },
];

export function FeaturesGrid() {
  return (
    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {features.map((feature) => (
        <div key={feature.title} className="space-y-3">
          <AnimatedIconBadge
            icon={feature.icon}
            className="inline-flex rounded-xl p-3"
          />
          <h3 className="text-base font-semibold">{feature.title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {feature.description}
          </p>
        </div>
      ))}
    </div>
  );
}
