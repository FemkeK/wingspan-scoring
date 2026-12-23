import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getGameSummaries } from "@/lib/games/queries";
import { GamesList } from "@/components/GamesList";
import { LinkButton } from "@/components/ui/Button";

export default async function GamesPage() {
  const t = await getTranslations("games");
  const supabase = await createClient();
  const games = await getGameSummaries(supabase);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>
        <LinkButton href="/games/new">{t("new")}</LinkButton>
      </div>

      {games.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("noGames")}</p>
      ) : (
        <GamesList games={games} />
      )}
    </div>
  );
}
