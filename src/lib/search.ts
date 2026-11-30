import type { Locale } from "next-intl";
import { explainShows } from "./ai/explain";
import { textToFilters } from "./ai/filters";
import { rankShows, type RankedShow } from "./ai/rank";
import type { Filters } from "./ai/schemas";
import type { Quota } from "./quota";
import { takeSearch } from "./rate-limit";
import { discoverShows } from "./tmdb/client";
import { toDiscoverQuery } from "./tmdb/filters";

// Every search that got counted says how many are left. `error` only lacks it
// when the database is the one that failed
export type SearchResult =
  | { status: "ok"; shows: RankedShow[]; filters: Filters; quota: Quota }
  | { status: "no_results"; filters: Filters; quota: Quota }
  | { status: "quota"; quota: Quota }
  | { status: "invalid_input" }
  | { status: "ai_error"; quota: Quota }
  | { status: "error"; quota?: Quota };

const MAX_LENGTH = 200;

// `text` arrives as a Server Action argument: anyone can send anything, not only a string
export async function searchByText(
  text: unknown,
  locale: Locale,
): Promise<SearchResult> {
  if (typeof text !== "string") return { status: "invalid_input" };
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LENGTH) {
    return { status: "invalid_input" };
  }

  // Counted before calling the AI: a search that fails later still counts
  const usage = await takeSearch();
  if (usage.status !== "ok") return usage;
  const { quota } = usage;

  const ai = await textToFilters(trimmed);
  if (ai.status === "error") return { status: "ai_error", quota };

  const result = await discoverShows(toDiscoverQuery(ai.filters), locale);
  if (result.status === "ok") {
    // If the explanation fails, the same shows go out without reasons: it never turns ok into an error
    const explained = await explainShows(trimmed, result.shows, locale);
    const shows =
      explained.status === "ok"
        ? rankShows(result.shows, explained.picks)
        : result.shows;
    return { status: "ok", shows, filters: ai.filters, quota };
  }
  if (result.status === "no_results") {
    return { status: "no_results", filters: ai.filters, quota };
  }
  return { status: "error", quota };
}
