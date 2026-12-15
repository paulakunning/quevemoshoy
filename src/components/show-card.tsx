import { useFormatter, useTranslations } from "next-intl";
import type { ShowSummary } from "@/lib/tmdb/shows";

// Year and rating; each one is left out when TMDB doesn't have it
export function ShowMeta({ show }: { show: ShowSummary }) {
  const t = useTranslations("Show");
  const format = useFormatter();

  return (
    <>
      {show.year !== null && <span>{show.year}</span>}
      {show.rating !== null && (
        <span>
          <span aria-hidden="true">★</span>{" "}
          <span className="sr-only">{t("ratingLabel")}</span>{" "}
          {format.number(show.rating, { maximumFractionDigits: 1 })}
        </span>
      )}
    </>
  );
}
