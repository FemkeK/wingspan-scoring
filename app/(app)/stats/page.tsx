import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getAllScoreDetails } from "@/lib/stats/queries";
import {
  computeBestPeriods,
  computePlayerStats,
  computeStartingPlayerAdvantage,
  listAvailablePeriods,
} from "@/lib/stats/aggregate";
import { SCORE_CATEGORIES } from "@/lib/constants/categories";
import { PlayerWinsByPeriod } from "@/components/stats/PlayerWinsByPeriod";
import { CategoryScoresByPeriod } from "@/components/stats/CategoryScoresByPeriod";
import { CategoryTrendChart } from "@/components/stats/CategoryTrendChart";
import { HeadToHead } from "@/components/stats/HeadToHead";
import { StatCard } from "@/components/ui/StatCard";

function formatMonth(locale: string, year: number, month: number) {
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(
    new Date(year, month - 1, 1),
  );
}

export default async function StatsPage() {
  const locale = await getLocale();
  const t = await getTranslations("stats");
  const tCommon = await getTranslations("common");

  const supabase = await createClient();
  const rows = await getAllScoreDetails(supabase);

  if (rows.length === 0) {
    return (
      <div>
        <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>
        <p className="mt-4 text-sm text-ink-muted">{t("noData")}</p>
      </div>
    );
  }

  const playerStats = computePlayerStats(rows);
  const bestMonth = computeBestPeriods(rows, "month");
  const bestYear = computeBestPeriods(rows, "year");
  const { years: availableYears, monthsByYear } = listAvailablePeriods(rows);
  const startingPlayerStats = computeStartingPlayerAdvantage(rows);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {t("overall")}
        </h2>
        <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t("gamesPlayed")} value={new Set(rows.map((r) => r.gameId)).size} />
          {bestYear.bestByHighest && (
            <StatCard
              label={`${t("bestYear")} (${t("byHighest")})`}
              value={bestYear.bestByHighest.year}
              hint={`${bestYear.bestByHighest.value} — ${bestYear.bestByHighest.playerName}`}
            />
          )}
          {bestMonth.bestByHighest && (
            <StatCard
              label={`${t("bestMonth")} (${t("byHighest")})`}
              value={formatMonth(
                locale,
                bestMonth.bestByHighest.year,
                bestMonth.bestByHighest.month!,
              )}
              hint={`${bestMonth.bestByHighest.value} — ${bestMonth.bestByHighest.playerName}`}
            />
          )}
          {bestMonth.bestByAverage && (
            <StatCard
              label={`${t("bestMonth")} (${t("byAverage")})`}
              value={formatMonth(
                locale,
                bestMonth.bestByAverage.year,
                bestMonth.bestByAverage.month!,
              )}
              hint={`${Math.round(bestMonth.bestByAverage.value)}`}
            />
          )}
          {startingPlayerStats.gamesWithStartingPlayer > 0 && (
            <StatCard
              label={t("startingPlayerAdvantage")}
              value={`${Math.round(startingPlayerStats.winRate * 100)}%`}
              hint={t("startingPlayerHint", {
                wins: startingPlayerStats.startingPlayerWins,
                total: startingPlayerStats.gamesWithStartingPlayer,
              })}
            />
          )}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {t("perPlayer")}
        </h2>
        <div className="mt-2 overflow-x-auto rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-ink-muted">
                <th className="border-b border-wood-300 px-3 py-2 font-medium">
                  {tCommon("players")}
                </th>
                <th className="border-b border-wood-300 px-3 py-2 font-medium">
                  {t("gamesPlayed")}
                </th>
                <th className="border-b border-wood-300 px-3 py-2 font-medium">{t("wins")}</th>
                <th className="border-b border-wood-300 px-3 py-2 font-medium">
                  {t("avgTotal")}
                </th>
                <th className="border-b border-wood-300 px-3 py-2 font-medium">
                  {t("highTotal")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-wood-300/40">
              {playerStats.map((p) => (
                <tr key={p.playerId}>
                  <td className="px-3 py-2 text-ink">{p.playerName}</td>
                  <td className="px-3 py-2 text-ink-muted">{p.gamesPlayed}</td>
                  <td className="px-3 py-2 text-ink-muted">{p.wins}</td>
                  <td className="px-3 py-2 text-ink-muted">{Math.round(p.avgTotal * 10) / 10}</td>
                  <td className="px-3 py-2 text-ink-muted">{p.highTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <PlayerWinsByPeriod
            rows={rows}
            availableYears={availableYears}
            monthsByYear={monthsByYear}
          />
        </div>
      </section>

      {new Set(rows.map((r) => r.playerId)).size >= 2 && (
        <section>
          <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
            {t("headToHead")}
          </h2>
          <div className="mt-2">
            <HeadToHead rows={rows} />
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {t("perCategory")}
        </h2>
        <div className="mt-2">
          <CategoryTrendChart rows={rows} categories={SCORE_CATEGORIES} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {t("categoryScoresTitle")}
        </h2>
        <div className="mt-2">
          <CategoryScoresByPeriod
            rows={rows}
            categories={SCORE_CATEGORIES}
            availableYears={availableYears}
            monthsByYear={monthsByYear}
          />
        </div>
      </section>
    </div>
  );
}
