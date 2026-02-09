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
    <input
      type="checkbox"
      role="switch"
      className={cn(
        "toggle toggle-primary",
        size === "sm" ? "toggle-sm" : "",
        className,
      )}
      checked={checked}
      defaultChecked={defaultChecked}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.target.checked);
      }}
      {...props}
    />
  );
}

export { Switch };
