import { describe, expect, it } from "vitest";
import type { ShowSummary } from "@/lib/tmdb/shows";
import { rankShows, type RankedShow } from "./rank";

// Five candidates with ids 1 to 5, in TMDB's order
const shows: ShowSummary[] = [1, 2, 3, 4, 5].map((id) => ({
  id,
  name: `Show ${id}`,
  year: 2020,
  rating: 8,
  posterPath: null,
  overview: `Overview ${id}`,
  genreIds: [],
}));

const ids = (ranked: RankedShow[]) => ranked.map((show) => show.id);
const whys = (ranked: RankedShow[]) => ranked.map((show) => show.why);

describe("rankShows", () => {
  it("puts the picks first, in the AI's order, and the rest after without a reason", () => {
    const ranked = rankShows(shows, [
      { id: 3, why: "Tres" },
      { id: 1, why: "Uno" },
    ]);

    expect(ids(ranked)).toEqual([3, 1, 2, 4, 5]);
    expect(whys(ranked)).toEqual([
      "Tres",
      "Uno",
      undefined,
      undefined,
      undefined,
    ]);
    expect(ranked[0]).toEqual({ ...shows[2], why: "Tres" });
  });

  it("skips an id that was not a candidate", () => {
    const ranked = rankShows(shows, [
      { id: 99, why: "Ajena" },
      { id: 2, why: "Dos" },
    ]);

    expect(ids(ranked)).toEqual([2, 1, 3, 4, 5]);
    expect(whys(ranked)).toEqual([
      "Dos",
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("uses the first pick of a repeated id", () => {
    const ranked = rankShows(shows, [
      { id: 4, why: "Primera" },
      { id: 2, why: "Dos" },
      { id: 4, why: "Segunda" },
    ]);

    expect(ids(ranked)).toEqual([4, 2, 1, 3, 5]);
    expect(whys(ranked)).toEqual([
      "Primera",
      "Dos",
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("keeps TMDB's order without reasons when there are no picks", () => {
    expect(rankShows(shows, [])).toEqual(shows);
  });

  it.each([[""], ["   "]])(
    "moves a show with the reason %j up, but without a reason",
    (why) => {
      const ranked = rankShows(shows, [{ id: 5, why }]);

      expect(ids(ranked)).toEqual([5, 1, 2, 3, 4]);
      expect(ranked[0]?.why).toBeUndefined();
    },
  );
});
