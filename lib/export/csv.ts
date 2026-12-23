import { SCORE_CATEGORIES } from "@/lib/constants/categories";
import type { ScoreDetailRow } from "@/lib/types/domain";

/** Semicolon separated: that is what Excel and Numbers expect with Dutch
 * regional settings. */
const SEPARATOR = ";";

function cell(value: string | number | boolean | undefined): string {
  if (value === undefined) return "";
  let text = String(value);
  // A spreadsheet would run text starting like this as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** One line per player per game, newest game first. */
export function scoresToCsv(rows: ScoreDetailRow[], notes: Record<string, string> = {}): string {
  const header = [
    "date",
    "game_id",
    "europe",
    "oceania",
    "asia",
    "americas",
    "player",
    "started",
    ...SCORE_CATEGORIES.map((c) => c.key),
    "total",
    "notes",
  ];

  const lines = [...rows]
    .sort(
      (a, b) =>
        b.playedOn.localeCompare(a.playedOn) ||
        a.gameId.localeCompare(b.gameId) ||
        a.playerName.localeCompare(b.playerName),
    )
    .map((row) =>
      [
        row.playedOn,
        row.gameId,
        row.expansions.europe,
        row.expansions.oceania,
        row.expansions.asia,
        row.expansions.americas,
        row.playerName,
        row.startingPlayerId === row.playerId,
        ...SCORE_CATEGORIES.map((c) => row.values[c.key]),
        row.total,
        notes[row.gameId],
      ]
        .map(cell)
        .join(SEPARATOR),
    );

  // The byte order mark makes Excel read names with accents correctly.
  return "\uFEFF" + [header.join(SEPARATOR), ...lines].join("\r\n") + "\r\n";
}
