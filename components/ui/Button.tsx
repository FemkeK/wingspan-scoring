import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "sm";

interface VariantOptions {
  variant?: Variant;
  size?: Size;
}

export function buttonVariants({ variant = "primary", size = "md" }: VariantOptions = {}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:opacity-50 disabled:pointer-events-none";

  const variants: Record<Variant, string> = {
    primary: "bg-forest-700 text-cream hover:bg-forest-900",
    secondary: "border border-wood-300 bg-cream text-ink hover:bg-parchment",
    danger: "text-danger hover:bg-danger/10",
    ghost: "text-ink-muted hover:text-ink",
  };

  const sizes: Record<Size, string> = {
    md: "min-h-10 px-4 py-2.5 text-sm",
    sm: "min-h-9 px-3 py-1.5 text-sm",
  };

  return cn(base, variants[variant], sizes[size]);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantOptions {}

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

interface LinkButtonProps extends ComponentProps<typeof Link>, VariantOptions {}

export function LinkButton({ variant, size, className, ...props }: LinkButtonProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
