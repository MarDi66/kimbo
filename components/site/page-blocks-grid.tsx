"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArticleIcon,
  CheckCircleIcon,
  LightningIcon,
  ListChecksIcon,
  QuestionIcon,
  TextAlignLeftIcon,
} from "@phosphor-icons/react";

const pageBlocks = [
  { icon: ArticleIcon, label: "Introduction" },
  { icon: LightningIcon, label: "Key Takeaways" },
  { icon: ListChecksIcon, label: "Steps" },
  { icon: QuestionIcon, label: "FAQ" },
  { icon: CheckCircleIcon, label: "Checklist" },
  { icon: TextAlignLeftIcon, label: "Transcript" },
];

function PopIcon({ icon: Icon }: { icon: typeof ArticleIcon }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "-80px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`rounded-lg bg-primary/10 p-2 text-primary ${
        visible ? "animate-pop-icon" : "scale-50 opacity-0"
      }`}
    >
      <Icon className="size-4" weight="duotone" />
    </div>
  );
}

export function PageBlocksGrid() {
  return (
    <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {pageBlocks.map((block) => (
        <div
          key={block.label}
          className="flex items-center gap-3 rounded-xl border border-border bg-card/80 px-4 py-3.5 backdrop-blur"
        >
          <PopIcon icon={block.icon} />
          <span className="text-sm font-medium">{block.label}</span>
        </div>
      ))}
    </div>
  );
}
