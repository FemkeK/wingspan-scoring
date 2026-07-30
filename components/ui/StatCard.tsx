import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  value?: string | number;
  hint?: string;
  href?: string;
  variant?: "default" | "cta";
  icon?: ReactNode;
}

export function StatCard({ label, value, hint, href, variant = "default", icon }: StatCardProps) {
  const isCta = variant === "cta";

  const baseClasses = cn(
    "flex flex-col justify-center rounded-lg border p-4 shadow-sm transition-colors",
    isCta
      ? "border-forest-900 bg-forest-700 hover:bg-forest-900"
      : "border-wood-300/50 bg-parchment",
  );

  const content = isCta ? (
    <>
      {icon && <div className="mb-2 text-cream">{icon}</div>}
      <p className="font-display text-base font-semibold text-cream">{label}</p>
    </>
  ) : (
    <>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClasses}>
        {content}
      </Link>
    );
  }

  return <div className={baseClasses}>{content}</div>;
}
