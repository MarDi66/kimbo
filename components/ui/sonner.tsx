"use client";

import {
  CheckCircle,
  Info,
  SpinnerGap,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = (props: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      icons={{
        success: <CheckCircle weight="fill" className="size-4" />,
        info: <Info weight="fill" className="size-4" />,
        warning: <WarningCircle weight="fill" className="size-4" />,
        error: <XCircle weight="fill" className="size-4" />,
        loading: <SpinnerGap className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: "border border-border bg-background text-foreground shadow-lg",
          title: "font-medium",
          description: "text-muted-foreground",
          success: "border-emerald-500/30",
          error: "border-destructive/30",
          warning: "border-amber-500/30",
          info: "border-sky-500/30",
          loading: "border-border",
          actionButton:
            "inline-flex h-8 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90",
          cancelButton:
            "inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
