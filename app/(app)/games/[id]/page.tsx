import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getGameDetail } from "@/lib/games/queries";
import { visibleCategories, EXPANSIONS } from "@/lib/constants/categories";
import { DeleteGameButton } from "@/components/DeleteGameButton";
import { ScoreTable } from "@/components/ScoreTable";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import type { ScoreValues } from "@/lib/types/domain";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("games");
  const tExpansions = await getTranslations("expansions");

  const supabase = await createClient();
  const game = await getGameDetail(supabase, id);

  if (!game) {
    notFound();
  }

  const categories = visibleCategories(game.expansions);
  const players = game.scores.map((s) => ({ id: s.playerId, name: s.playerName }));
  const values: Record<string, ScoreValues> = {};
  const totals: Record<string, number> = {};
  for (const score of game.scores) {
    values[score.playerId] = score.values;
    totals[score.playerId] = score.total;
  }
  const startingPlayerName = game.scores.find(
    (s) => s.playerId === game.startingPlayerId,
  )?.playerName;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/games" className="text-sm text-ink-muted hover:text-ink">
          &larr; {t("backToList")}
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-xl font-semibold text-forest-900">
            {t("playedOn", { date: game.playedOn })}
          </h1>
          <div className="flex items-center gap-4">
            <LinkButton href={`/games/${game.id}/edit`} variant="secondary" size="sm">
              {t("editGame")}
            </LinkButton>
            <DeleteGameButton gameId={game.id} />
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXPANSIONS.filter((e) => game.expansions[e.key]).map((e) => (
            <Badge key={e.key}>{tExpansions(e.labelKey)}</Badge>
          ))}
        </div>
        {startingPlayerName && (
          <p className="mt-2 text-sm text-ink-muted">
            {t("startedBy", { name: startingPlayerName })}
          </p>
        )}
      </div>

      <ScoreTable categories={categories} players={players} values={values} totals={totals} />

      {game.notes && <p className="text-sm text-ink-muted">{game.notes}</p>}
    </div>
  );
}
