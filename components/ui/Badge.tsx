import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-wood-300 bg-cream px-2 py-0.5 text-xs text-wood-700",
        className,
      )}
      {...props}
    />
  );
}
