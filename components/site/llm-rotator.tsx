"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";
import { useEffect, useState } from "react";

const llms = [
  { name: "ChatGPT", logo: "/openai-logo.png" },
  { name: "Claude", logo: "/claude-logo.png" },
  { name: "Gemini", logo: "/gemini-logo.png" },
  { name: "Perplexity", logo: "/perplexity-png.png" },
];

export function LlmRotator() {
  const [index, setIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % llms.length);
        setIsVisible(true);
      }, 300);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const current = llms[index];

  return (
    <span
      className={`inline-flex items-center gap-2 transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`}
    >
      <Image
        src={current.logo}
        alt={current.name}
        width={40}
        height={40}
        className={cn("size-8 rounded-md sm:size-10 lg:size-12", current.name === 'ChatGPT' && "dark:invert")}
      />
      {current.name}
    </span>
  );
}
