"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { cn } from "@/lib/utils";

type IconComponent = ComponentType<{ className?: string }>;

type AnimatedIconBadgeProps = {
  icon: IconComponent;
  className?: string;
  iconClassName?: string;
  rootMargin?: string;
};

export function AnimatedIconBadge({
  icon: Icon,
  className,
  iconClassName,
  rootMargin = "-80px 0px",
}: AnimatedIconBadgeProps) {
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
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={ref}
      className={cn(
        "bg-primary/10 text-primary",
        visible ? "animate-pop-icon" : "scale-50 opacity-0",
        className
      )}
    >
      <Icon className={cn("size-5", iconClassName)} />
    </div>
  );
}
