import type { NextRequest } from "next/server";
import { scoresToCsv } from "@/lib/export/csv";
import { toScoreDetailRow } from "@/lib/stats/queries";
import { fetchAllRows } from "@/lib/supabase/fetchAll";
import { createClient } from "@/lib/supabase/server";

/** Downloads a backup: /export?format=csv for a spreadsheet, otherwise JSON with
 * the complete tables. A failed query gives an error, never a partial file. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  const today = new Date().toISOString().slice(0, 10);

  try {
    const games = await fetchAllRows((from, to) =>
      supabase.from("games").select("*").order("id").range(from, to),
    );

    let body: string;
    if (format === "csv") {
      const rows = await fetchAllRows((from, to) =>
        supabase.from("score_details").select("*").order("score_id").range(from, to),
      );
      const notes = Object.fromEntries(games.map((g) => [g.id, g.notes ?? ""]));
      body = scoresToCsv(rows.map(toScoreDetailRow), notes);
    } else {
      const players = await fetchAllRows((from, to) =>
        supabase.from("players").select("*").order("id").range(from, to),
      );
      const gameScores = await fetchAllRows((from, to) =>
        supabase.from("game_scores").select("*").order("id").range(from, to),
      );
      body = JSON.stringify(
        { exportedAt: new Date().toISOString(), players, games, game_scores: gameScores },
        null,
        2,
      );
    }

    return new Response(body, {
      headers: {
        "Content-Type": `${format === "csv" ? "text/csv" : "application/json"}; charset=utf-8`,
        "Content-Disposition": `attachment; filename="wingspan-${today}.${format}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("export failed:", error);
    return new Response("Export failed", { status: 500 });
  }
}
