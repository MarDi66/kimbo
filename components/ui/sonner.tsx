"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = (props: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "border border-base-300 bg-base-100 text-base-content shadow-lg",
          title: "font-medium",
          description: "text-base-content/70",
          success: "border-success/40",
          error: "border-error/40",
          warning: "border-warning/40",
          info: "border-info/40",
          loading: "border-base-300",
          actionButton: "btn btn-primary btn-sm",
          cancelButton: "btn btn-ghost btn-sm",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
