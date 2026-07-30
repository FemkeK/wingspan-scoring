import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getGameDetail } from "@/lib/games/queries";
import { GameForm } from "@/components/GameForm";
import type { ScoreValues } from "@/lib/types/domain";

export default async function EditGamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("games");
  const supabase = await createClient();

  const game = await getGameDetail(supabase, id);
  if (!game) {
    notFound();
  }

  // Include every player (including archived) so past participants stay editable.
  const { data: allPlayers } = await supabase.from("players").select("id, name").order("name");

  const values: Record<string, ScoreValues> = {};
  for (const score of game.scores) {
    values[score.playerId] = score.values;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-xl font-semibold text-forest-900">{t("editGame")}</h1>
      <GameForm
        players={allPlayers ?? []}
        mode="edit"
        gameId={game.id}
        initial={{
          playedOn: game.playedOn,
          notes: game.notes,
          expansions: game.expansions,
          playerOrder: game.scores.map((s) => s.playerId),
          values,
          startingPlayerId: game.startingPlayerId,
        }}
      />
    </div>
  );
}
