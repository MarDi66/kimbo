"use client";

import { useEffect, useRef, useState } from "react";

const mobileDirections = ["left", "right", "left", "right"] as const;
const desktopDirections = ["left", "top", "bottom", "right"] as const;

export function AnimatedStepCard({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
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
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="opacity-0"
      data-animate={visible || undefined}
      data-mobile-dir={mobileDirections[index % mobileDirections.length]}
      data-desktop-dir={desktopDirections[index % desktopDirections.length]}
      style={{ animationDelay: `${index * 500}ms` }}
    >
      {children}
    </div>
  );
}
