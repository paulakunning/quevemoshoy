import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { PillSlug } from "@/lib/home-state";
import { GENRES } from "@/lib/tmdb/genres";
import { MOODS } from "@/lib/tmdb/moods";

// Links, not buttons: each pill is a URL (?genre=mystery, ?mood=binge) that can be shared
export function Pills({ active }: { active?: PillSlug }) {
  const t = useTranslations();

  return (
    <nav aria-labelledby="pills-title" className="mt-6 text-left lg:mt-8">
      <p id="pills-title" className="font-display text-lg font-bold">
        {t("Pills.title")}
      </p>
      <PillGroup id="pills-genres" label={t("Pills.genres")}>
        {GENRES.map(({ slug }) => (
          <Pill key={slug} query={{ genre: slug }} current={slug === active}>
            {t(`Genres.${slug}`)}
          </Pill>
        ))}
      </PillGroup>
      <PillGroup id="pills-moods" label={t("Pills.moods")}>
        {MOODS.map(({ slug }) => (
          <Pill key={slug} query={{ mood: slug }} current={slug === active}>
            {t(`Moods.${slug}`)}
          </Pill>
        ))}
      </PillGroup>
    </nav>
  );
}

function PillGroup({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    // On a phone each group is one row that scrolls sideways, faded at the right
    // edge to say there is more; from lg the pills wrap onto more lines
    <div
      role="group"
      aria-labelledby={id}
      className="mt-2 flex items-center gap-3 lg:mt-4 lg:block"
    >
      <p
        id={id}
        className="w-14 shrink-0 text-sm text-muted-foreground lg:w-auto"
      >
        {label}
      </p>
      {/* The padding keeps the focus outline from being cut by the scroll box */}
      <div className="-my-1 flex min-w-0 gap-2 overflow-x-auto p-1 [scrollbar-width:none] mask-[linear-gradient(to_right,black_85%,transparent)] lg:mt-1 lg:flex-wrap lg:overflow-visible lg:mask-none">
        {children}
      </div>
    </div>
  );
}

function Pill({
  query,
  current,
  children,
}: {
  query: Record<string, string>;
  current: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={{ pathname: "/", query }}
      aria-current={current ? "page" : undefined}
      className="flex min-h-11 shrink-0 items-center rounded-full whitespace-nowrap border border-border bg-card px-4 text-sm font-medium transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
    >
      {children}
    </Link>
  );
}
