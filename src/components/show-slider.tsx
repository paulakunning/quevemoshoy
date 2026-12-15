"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { RankedShow } from "@/lib/ai/rank";
import type { Filters } from "@/lib/ai/schemas";
import { posterUrl } from "@/lib/tmdb/shows";
import { cn } from "@/lib/utils";
import { Ball } from "./ball";
import { Chips } from "./chips";
import { AskAgainButton, askAgainClass } from "./search-form";
import { ShowMeta } from "./show-card";

// A horizontal move shorter than this is a tap or a shaky finger, not a swipe
const SWIPE_PX = 30;

// The results, one show at a time inside the ball. Arrows, the picker (dots on a
// phone, posters from lg), ← → and a swipe on the ball all change `index`.
// It starts on the first show: <HomeView> gives it a new key with new results.
// `filters` only comes with a text search: then the chips show too
export function ShowSlider({
  shows,
  filters,
}: {
  shows: RankedShow[];
  filters?: Filters;
}) {
  const t = useTranslations();
  const [index, setIndex] = useState(0);
  // Said by screen readers on a move; empty on arrival, which role="status" already says
  const [announcement, setAnnouncement] = useState("");
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const show = shows[index];
  if (!show) return null;
  const many = shows.length > 1;

  function go(to: number) {
    const next = (to + shows.length) % shows.length;
    const target = shows[next];
    if (!target) return;
    setIndex(next);
    setAnnouncement(
      t("Slider.current", {
        rank: next + 1,
        count: shows.length,
        name: target.name,
      }),
    );
  }

  return (
    <section
      className="text-center lg:grid lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-20 lg:text-left"
      onKeyDown={(event) => {
        if (!many) return;
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
    >
      {/* touch-pan-y: the page still scrolls up and down over the ball */}
      <div
        data-testid="ball-swipe"
        className="relative mx-auto w-fit touch-pan-y pt-2"
        onPointerDown={(event) => {
          pointer.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onPointerUp={(event) => {
          const start = pointer.current;
          pointer.current = null;
          if (!start || !many) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
            go(index + (dx < 0 ? 1 : -1));
          }
        }}
      >
        <Ball
          state="revealed"
          posters={shows.map((s) =>
            s.posterPath ? posterUrl(s.posterPath, "w500") : undefined,
          )}
          current={index}
        />
        {many && (
          <>
            <Arrow
              label={t("Slider.prev")}
              onClick={() => go(index - 1)}
              className="left-0 -translate-x-1/3"
            >
              ‹
            </Arrow>
            <Arrow
              label={t("Slider.next")}
              onClick={() => go(index + 1)}
              className="right-0 translate-x-1/3"
            >
              ›
            </Arrow>
          </>
        )}
      </div>

      <div className="deal flex flex-col">
        {many && (
          // Under the ball on a phone; at the end of the column from lg
          <div
            role="group"
            aria-label={t("Slider.picker")}
            className="order-first mt-3 flex justify-center gap-1 lg:order-last lg:mt-8 lg:justify-start lg:gap-3"
          >
            {shows.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={t("Slider.pick", { rank: i + 1, name: item.name })}
                aria-current={i === index ? "true" : undefined}
                onClick={() => go(i)}
                className="group flex h-8 items-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-ring lg:h-auto lg:rounded-xl lg:p-1"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-border transition-all group-aria-[current=true]:w-7 group-aria-[current=true]:bg-primary lg:hidden" />
                <span className="hidden w-16 opacity-55 transition group-hover:opacity-80 group-aria-[current=true]:-translate-y-1.5 group-aria-[current=true]:opacity-100 lg:block">
                  {item.posterPath ? (
                    <Image
                      src={posterUrl(item.posterPath, "w185")}
                      alt=""
                      width={64}
                      height={96}
                      className="aspect-2/3 w-16 rounded-lg border-2 border-transparent bg-surface-2 object-cover group-aria-[current=true]:border-primary"
                    />
                  ) : (
                    <span className="block aspect-2/3 w-16 rounded-lg bg-surface-2" />
                  )}
                  <span className="mt-1 block text-center font-display font-bold text-primary">
                    {i + 1}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        <p className="hidden text-muted-foreground lg:block">
          {t("Slider.kicker", { count: shows.length })}
        </p>
        <div key={show.id} className="swap mt-3 lg:mt-2">
          <h2 className="font-display text-2xl leading-tight font-extrabold lg:text-4xl">
            <span className="text-primary">{index + 1}</span> {show.name}
          </h2>
          <p className="mt-1 flex justify-center gap-3 text-sm text-muted-foreground lg:mt-3 lg:justify-start lg:text-lg">
            <ShowMeta show={show} />
          </p>
          {/* The AI's reason replaces the overview: whole and in the normal color.
              Four lines kept, so the buttons don't move from one show to the next */}
          <p
            className={cn(
              "mx-auto mt-3 min-h-[4lh] max-w-sm text-lg leading-snug lg:mx-0 lg:max-w-lg lg:text-xl",
              !show.why && "line-clamp-4 text-muted-foreground",
            )}
          >
            {show.why || show.overview || t("Show.noOverview")}
          </p>
        </div>
        <div className="mt-4 flex flex-col items-center gap-3 lg:flex-row">
          <Link
            href={`/shows/${show.id}`}
            className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:h-12 lg:px-7 lg:text-base"
          >
            {t("Show.details")}
          </Link>
          {filters ? (
            <AskAgainButton />
          ) : (
            <Link href="/" className={askAgainClass}>
              {t("Search.again")}
            </Link>
          )}
        </div>
        {filters && <Chips filters={filters} />}
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}

function Arrow({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className: string;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-card text-2xl leading-none transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95 lg:size-13",
        className,
      )}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
