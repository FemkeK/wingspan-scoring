"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { signOut } from "@/lib/actions/auth";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { BirdIcon } from "@/components/icons/BirdIcon";
import { HamburgerIcon } from "@/components/icons/HamburgerIcon";
import { CloseIcon } from "@/components/icons/CloseIcon";
import { clearMirror } from "@/lib/offline/mirror";
import { cn } from "@/lib/utils/cn";

const LINKS = [
  { href: "/", key: "dashboard" },
  { href: "/games", key: "games" },
  { href: "/players", key: "players" },
  { href: "/stats", key: "stats" },
] as const;

/** Logging out also removes the games stored for offline reading. */
function forgetOfflineCopy() {
  clearMirror().catch(() => {});
}

export function NavBar() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const [isOpen, setIsOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsOpen(false);
  }

  return (
    <header className="border-b border-wood-300 bg-cream">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <BirdIcon className="h-7 w-7 text-forest-700" />
          <span className="font-display text-lg font-semibold text-forest-900">
            Wingspan Scoring
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm sm:flex">
          {LINKS.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "border-b-2 pb-1 transition-colors",
                  isActive
                    ? "border-gold-500 font-semibold text-forest-700"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {t(link.key)}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 sm:flex">
          <LocaleSwitcher />
          <Link href="/account" className="text-sm text-ink-muted hover:text-ink">
            {t("account")}
          </Link>
          <form action={signOut} onSubmit={forgetOfflineCopy}>
            <button type="submit" className="text-sm text-ink-muted hover:text-ink">
              {t("logout")}
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center text-forest-900 sm:hidden"
          aria-label={t("dashboard")}
        >
          {isOpen ? <CloseIcon className="h-6 w-6" /> : <HamburgerIcon className="h-6 w-6" />}
        </button>
      </div>

      {isOpen && (
        <nav className="border-t border-wood-300 bg-cream sm:hidden">
          {LINKS.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "block min-h-11 border-l-4 px-4 py-3 text-sm",
                  isActive
                    ? "border-gold-500 bg-gold-200/40 font-semibold text-forest-700"
                    : "border-transparent text-ink-muted",
                )}
              >
                {t(link.key)}
              </Link>
            );
          })}
          <div className="flex items-center justify-between border-t border-wood-300 px-4 py-3">
            <LocaleSwitcher />
            <Link href="/account" className="text-sm text-ink-muted hover:text-ink">
              {t("account")}
            </Link>
            <form action={signOut} onSubmit={forgetOfflineCopy}>
              <button type="submit" className="text-sm text-ink-muted hover:text-ink">
                {t("logout")}
              </button>
            </form>
          </div>
        </nav>
      )}
    </header>
  );
}
