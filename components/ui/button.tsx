import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link";

type ButtonSize =
  | "default"
  | "xs"
  | "sm"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const buttonVariantClasses: Record<ButtonVariant, string> = {
  default: "btn-primary",
  destructive: "btn-error",
  outline: "btn-outline",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  link: "btn-link no-underline hover:underline",
};

const buttonSizeClasses: Record<ButtonSize, string> = {
  default: "",
  xs: "btn-xs",
  sm: "btn-sm",
  lg: "btn-lg",
  icon: "btn-square",
  "icon-xs": "btn-xs btn-square",
  "icon-sm": "btn-sm btn-square",
  "icon-lg": "btn-lg btn-square",
};

function composeEventHandlers<E>(
  theirHandler?: (event: E) => void,
  ourHandler?: (event: E) => void,
) {
  return (event: E) => {
    theirHandler?.(event);
    if (!(event as { defaultPrevented?: boolean }).defaultPrevented) {
      ourHandler?.(event);
    }
  };
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "btn gap-2",
    buttonVariantClasses[variant],
    buttonSizeClasses[size],
    className,
  );

  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<{
      className?: string;
      onClick?: React.MouseEventHandler;
    }>;

    if (!React.isValidElement(child)) {
      return null;
    }

    const childProps = child.props;

    return React.cloneElement(child, {
      ...props,
      className: cn(classes, childProps.className),
      onClick: composeEventHandlers(childProps.onClick, props.onClick),
    });
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export { Button };
