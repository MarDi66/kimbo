import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "textarea min-h-24 w-full",
        props["aria-invalid"] ? "textarea-error" : "",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
