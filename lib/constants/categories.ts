import type { Expansion, ScoreCategoryKey } from "@/lib/types/domain";

export interface ScoreCategoryDef {
  key: ScoreCategoryKey;
  labelKey: string;
  gatedBy: Expansion | null;
}

// Order matches the paper score sheet: Vogels, Bonuskaarten, Einde ronde doelen,
// Eieren, Voedsel op kaarten, Weggestopte kaarten, Nectar, Groep Duetfiches, Kolibriespoor.
export const SCORE_CATEGORIES: ScoreCategoryDef[] = [
  { key: "birds", labelKey: "birds", gatedBy: null },
  { key: "bonus_cards", labelKey: "bonusCards", gatedBy: null },
  { key: "round_goals", labelKey: "roundGoals", gatedBy: null },
  { key: "eggs", labelKey: "eggs", gatedBy: null },
  { key: "food_on_cards", labelKey: "foodOnCards", gatedBy: null },
  { key: "tucked_cards", labelKey: "tuckedCards", gatedBy: null },
  { key: "nectar", labelKey: "nectar", gatedBy: "oceania" },
  { key: "duet_group", labelKey: "duetGroup", gatedBy: "asia" },
  { key: "hummingbird_track", labelKey: "hummingbirdTrack", gatedBy: "asia" },
];

export const EXPANSIONS: { key: Expansion; labelKey: string }[] = [
  { key: "europe", labelKey: "europe" },
  { key: "oceania", labelKey: "oceania" },
  { key: "asia", labelKey: "asia" },
  { key: "americas", labelKey: "americas" },
];

export function visibleCategories(active: Record<Expansion, boolean>): ScoreCategoryDef[] {
  return SCORE_CATEGORIES.filter((c) => c.gatedBy === null || active[c.gatedBy]);
}
