"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type SwitchProps = Omit<React.ComponentProps<"input">, "size" | "onChange"> & {
  size?: "sm" | "default";
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
};

function Switch({
  className,
  size = "default",
  checked,
  defaultChecked,
  onCheckedChange,
  onChange,
  ...props
}: SwitchProps) {
  return (
    <label
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center",
        props.disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={(event) => {
          onChange?.(event);
          onCheckedChange?.(event.target.checked);
        }}
        {...props}
      />
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-6 w-11 items-center rounded-full border border-transparent bg-input transition-colors after:ml-[2px] after:block after:size-5 after:rounded-full after:bg-background after:shadow-sm after:transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-checked:bg-primary peer-checked:after:translate-x-5",
          size === "sm" &&
            "h-5 w-9 after:size-4 peer-checked:after:translate-x-4",
        )}
      />
    </label>
  );
}

export { Switch };
