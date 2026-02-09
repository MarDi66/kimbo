import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "ghost"
  | "link";

type BadgeProps = React.ComponentProps<"span"> & {
  asChild?: boolean;
  variant?: BadgeVariant;
};

const badgeVariantClasses: Record<BadgeVariant, string> = {
  default: "badge-primary",
  secondary: "badge-secondary",
  destructive: "badge-error",
  outline: "badge-outline",
  ghost: "badge-outline",
  link: "badge-ghost underline",
};

function Badge({
  className,
  variant = "default",
  asChild = false,
  children,
  ...props
}: BadgeProps) {
  const classes = cn("badge", badgeVariantClasses[variant], className);

  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<{
      className?: string;
    }>;

    if (!React.isValidElement(child)) {
      return null;
    }

    const childProps = child.props;

    return React.cloneElement(child, {
      ...props,
      className: cn(classes, childProps.className),
    });
  }

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
}

export { Badge };
