import type { ShowSummary } from "@/lib/tmdb/shows";
import type { ShowReason } from "./schemas";

export type RankedShow = ShowSummary & { why?: string };

// The shows the AI picked go first, in its order and with their reason;
// the rest go after, in TMDB's order and without one. The AI's answer is not
// trusted: an id we didn't send or a repeated id is skipped, and a blank
// reason counts as none. Always returns the same shows it got.
export function rankShows(
  shows: ShowSummary[],
  picks: ShowReason[],
): RankedShow[] {
  const result: RankedShow[] = [];

  for (const pick of picks) {
    const show = shows.find((s) => s.id === pick.id);
    if (!show || result.some((s) => s.id === pick.id)) continue;
    if (pick.why.trim()) {
      result.push({ ...show, why: pick.why });
    } else {
      result.push(show);
    }
  }

  for (const show of shows) {
    if (!result.some((s) => s.id === show.id)) result.push(show);
  }

  return result;
}
