import "server-only";
import { createGroq, type GroqLanguageModelChatOptions } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import type { Locale } from "next-intl";
import { env } from "@/lib/env";
import { genreSlugsFromIds } from "@/lib/tmdb/filters";
import type { ShowSummary } from "@/lib/tmdb/shows";
import { picksSchema, type ShowReason } from "./schemas";

const LANGUAGES: Record<Locale, string> = {
  es: "Spanish (Argentina)",
  en: "English",
};

function systemPrompt(locale: Locale) {
  return `You get a request for TV shows and a list of candidate shows, as JSON.
Order the candidates from the one that best fits the request to the one that fits it least, and write one sentence for each saying why someone who made that request would enjoy it.
Rules:
- Use only the ids from the list.
- Write each sentence in ${LANGUAGES[locale]}, in at most 120 characters.
- Say what the show has that fits the request, never what it lacks.
- Use only the data you get. Do not invent actors, awards, seasons, or the length of the show or its episodes.
- Do not repeat the show's title in the sentence.`;
}

export type ExplainResult =
  { status: "ok"; picks: ShowReason[]; tokens: number } | { status: "error" };

// Never throws: a slow, down or misconfigured AI becomes { status: "error" }
export async function explainShows(
  text: string,
  shows: ShowSummary[],
  locale: Locale,
): Promise<ExplainResult> {
  try {
    const groq = createGroq({ apiKey: env("GROQ_API_KEY") });
    const { output, usage } = await generateText({
      model: groq("openai/gpt-oss-20b"),
      output: Output.object({ schema: picksSchema }),
      system: systemPrompt(locale),
      prompt: JSON.stringify({
        request: text,
        shows: shows.map((show) => ({
          id: show.id,
          name: show.name,
          year: show.year,
          genres: genreSlugsFromIds(show.genreIds),
          overview: show.overview,
        })),
      }),
      temperature: 0,
      timeout: 10_000,
      providerOptions: {
        groq: {
          reasoningEffort: "low",
        } satisfies GroqLanguageModelChatOptions,
      },
    });
    return {
      status: "ok",
      picks: output.picks,
      tokens: usage.totalTokens ?? 0,
    };
  } catch (error) {
    console.error(error);
    return { status: "error" };
  }
}
