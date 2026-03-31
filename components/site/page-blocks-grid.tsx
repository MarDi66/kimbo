"use client";

import {
  ArticleIcon,
  CheckCircleIcon,
  LightningIcon,
  ListChecksIcon,
  QuestionIcon,
  TextAlignLeftIcon,
} from "@phosphor-icons/react";
import { AnimatedIconBadge } from "@/components/site/animated-icon-badge";

const pageBlocks = [
  { icon: ArticleIcon, label: "Introduction" },
  { icon: LightningIcon, label: "Key Takeaways" },
  { icon: ListChecksIcon, label: "Steps" },
  { icon: QuestionIcon, label: "FAQ" },
  { icon: CheckCircleIcon, label: "Checklist" },
  { icon: TextAlignLeftIcon, label: "Transcript" },
];

export function PageBlocksGrid() {
  return (
    <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {pageBlocks.map((block) => (
        <div
          key={block.label}
          className="flex items-center gap-3 rounded-xl border border-border bg-card/80 px-4 py-3.5 backdrop-blur"
        >
          <AnimatedIconBadge
            icon={block.icon}
            className="rounded-lg p-2"
            iconClassName="size-4"
          />
          <span className="text-sm font-medium">{block.label}</span>
        </div>
      ))}
    </div>
  );
}
