import { z } from "zod";

// Genres the AI may pick from. For TV, TMDB has horror and romance as keywords, not genres
export const FILTER_GENRES = [
  "action",
  "animation",
  "comedy",
  "crime",
  "documentary",
  "drama",
  "family",
  "horror",
  "mystery",
  "reality",
  "romance",
  "sci-fi",
  "war",
  "western",
] as const;

export type FilterGenre = (typeof FILTER_GENRES)[number];

export const filtersSchema = z.object({
  include: z.array(z.enum(FILTER_GENRES)).max(3),
  exclude: z.array(z.enum(FILTER_GENRES)).max(3),
  maxRuntime: z.number().int().min(5).max(180).nullable(),
});

export type Filters = z.infer<typeof filtersSchema>;

// What the second call answers: the shows it recommends, best first, each with
// a reason. The prompt asks for 120 characters; the schema allows 200 because
// Groq rejects the whole answer when one field breaks it
export const picksSchema = z.object({
  picks: z
    .array(
      z.object({
        id: z.number().int(),
        why: z.string().min(1).max(200),
      }),
    )
    .max(5),
});

export type ShowReason = z.infer<typeof picksSchema>["picks"][number];
