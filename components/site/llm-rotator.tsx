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

  return (
    <span
      className={`inline-flex items-center gap-2 transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`}
    >
      {llms.map((llm, i) => (
        <Image
          key={llm.name}
          src={llm.logo}
          alt={llm.name}
          width={40}
          height={40}
          priority
          className={cn(
            "size-8 rounded-md sm:size-10 lg:size-12",
            llm.name === "ChatGPT" && "dark:invert",
            i !== index && "hidden",
          )}
        />
      ))}
      {llms[index].name}
    </span>
  );
}
