import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandLinkProps = {
  href?: string;
  className?: string;
  imageClassName?: string;
  labelClassName?: string;
};

export function BrandLink({
  href = "/",
  className,
  imageClassName,
  labelClassName,
}: BrandLinkProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-3 text-foreground", className)}
    >
      <Image
        src="/kimbo-logo.webp"
        alt="Kimbo"
        width={96}
        height={96}
        className={cn("h-10 w-10 rounded-xl object-cover dark:invert", imageClassName)}
      />
      <span className={cn("text-lg font-semibold tracking-tight", labelClassName)}>
        kimbo
      </span>
    </Link>
  );
}
