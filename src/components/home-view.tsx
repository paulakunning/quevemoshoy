import { useTranslations } from "next-intl";
import type { HomeState } from "@/lib/home-state";
import { Ball } from "./ball";
import { Pills } from "./pills";
import { SearchForm } from "./search-form";
import { ShowSlider } from "./show-slider";

// For a pill the message talks about the option; without one, about the text written
const MESSAGE_KEYS = {
  empty: { pill: "empty", text: "textEmpty" },
  error: { pill: "error", text: "textError" },
} as const;

// The whole home page for one state: data comes in, interface comes out.
// It doesn't fetch anything, which is what makes it easy to test
export function HomeView({ state }: { state: HomeState }) {
  const t = useTranslations();
  const shows = state.kind === "results" ? state.shows : [];
  const top = shows[0];
  const pill = "pill" in state ? state.pill : undefined;
  const failed = state.kind === "empty" || state.kind === "error";
  const message = failed
    ? MESSAGE_KEYS[state.kind][pill ? "pill" : "text"]
    : state.kind === "quota"
      ? state.global
        ? "quotaGlobal"
        : "quota"
      : undefined;
  // Two words in the ball's triangle answer a text search; a pill only gets the message
  const ballWords =
    state.kind === "quota" ? "quota" : failed && !pill ? state.kind : undefined;

  const ball = ballWords ? (
    <Ball
      state="message"
      lines={[t(`Ball.${ballWords}.top`), t(`Ball.${ballWords}.bottom`)]}
    />
  ) : (
    // While waiting, the start stays still and only the ball pulses. The reveal
    // waits for the results: each state mounts a new ball, so an animation
    // started here would play again when they arrive
    <Ball
      state={
        state.kind === "loading" || state.kind === "thinking"
          ? "loading"
          : "idle"
      }
    />
  );

  return (
    // globals.css reads data-home-state (header brand, size of the ball)
    <div data-home-state={state.kind}>
      {/* Screen readers announce changes inside role="status" */}
      <p role="status" className="sr-only">
        {(state.kind === "loading" || state.kind === "thinking") &&
          t("Home.loading")}
        {top && t("Home.ready", { count: shows.length, name: top.name })}
      </p>

      {state.kind === "results" ? (
        <>
          {/* A new key with new results: the slider starts over on the first show */}
          <ShowSlider
            key={shows.map((show) => show.id).join()}
            shows={shows}
            filters={state.filters}
          />
          {/* They come in with the show, so they don't move while the ball reveals */}
          <div className="deal">
            <Pills active={pill} />
          </div>
        </>
      ) : (
        // One column on a phone; from lg, the ball on the left and the rest on the right
        <div className="lg:grid lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-20">
          <div className="pt-2">{ball}</div>
          <div className="text-center lg:text-left">
            <Intro />
            {message && (
              <StateMessage
                title={t(`States.${message}.title`)}
                text={t(`States.${message}.text`)}
              />
            )}
            <SearchForm />
            <Pills active={pill} />
          </div>
        </div>
      )}
    </div>
  );
}

function Intro() {
  const t = useTranslations("Home");

  return (
    <div className="mt-4 lg:mt-0">
      <h1 className="font-display text-3xl leading-none font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
        {t("title")}
      </h1>
      <p className="mx-auto mt-3 max-w-xs text-muted-foreground lg:mx-0 lg:max-w-none lg:text-lg">
        {t("subtitle")}
      </p>
    </div>
  );
}

export function StateMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-primary/50 bg-card p-4 text-left">
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </div>
  );
}
