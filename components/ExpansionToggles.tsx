"use client";

import { useTranslations } from "next-intl";
import { EXPANSIONS } from "@/lib/constants/categories";
import type { ExpansionFlags } from "@/lib/types/domain";

interface Props {
  value: ExpansionFlags;
  onChange: (value: ExpansionFlags) => void;
}

export function ExpansionToggles({ value, onChange }: Props) {
  const t = useTranslations("expansions");

  return (
    <div className="flex flex-wrap gap-4">
      {EXPANSIONS.map((expansion) => (
        <label key={expansion.key} className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={value[expansion.key]}
            onChange={(e) => onChange({ ...value, [expansion.key]: e.target.checked })}
            className="h-5 w-5 rounded border-wood-300 accent-forest-700"
          />
          {t(expansion.labelKey)}
        </label>
      ))}
    </div>
  );
}
