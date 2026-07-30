import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getGameSummaries } from "@/lib/games/queries";
import { EXPANSIONS } from "@/lib/constants/categories";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default async function GamesPage() {
  const t = await getTranslations("games");
  const tExpansions = await getTranslations("expansions");
  const tCommon = await getTranslations("common");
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
        <ul className="divide-y divide-wood-300/40 rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
          {games.map((game) => (
            <li key={game.id}>
              <Link
                href={`/games/${game.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-gold-200/20"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{game.playedOn}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {EXPANSIONS.filter((e) => game.expansions[e.key]).map((e) => (
                      <Badge key={e.key}>{tExpansions(e.labelKey)}</Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right text-sm text-ink-muted">
                  <p>
                    {game.playerCount} {tCommon("players")}
                  </p>
                  <p className="font-semibold text-ink">{game.topTotal}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
