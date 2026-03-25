"use client";

import { type ReactNode, useCallback } from "react";

type ScrollToCenterLinkProps = {
  targetId: string;
  children: ReactNode;
  className?: string;
};

export function ScrollToCenterLink({
  targetId,
  children,
  className,
}: ScrollToCenterLinkProps) {
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
    [targetId]
  );

  return (
    <a href={`#${targetId}`} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
