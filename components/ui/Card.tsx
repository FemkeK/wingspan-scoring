import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-wood-300/50 bg-parchment p-4 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}
