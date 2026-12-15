import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import type { RankedShow } from "@/lib/ai/rank";
import type { Filters } from "@/lib/ai/schemas";
import es from "@/messages/es.json";
import { SearchProvider } from "./search-provider";
import { ShowSlider } from "./show-slider";

vi.mock("@/app/[locale]/actions", () => ({ searchAction: vi.fn() }));

function show(id: number, name: string, overview = `Sinopsis de ${name}`) {
  return {
    id,
    name,
    year: 2010,
    rating: 8,
    posterPath: `/${id}.jpg`,
    overview,
    genreIds: [],
  } satisfies RankedShow;
}

const mentalista = show(5920, "El mentalista");
const monk = show(1695, "Monk");
const shows: RankedShow[] = [
  mentalista,
  monk,
  show(873, "Colombo"),
  show(19885, "Sherlock"),
  show(78191, "You"),
];

function renderSlider(list: RankedShow[] = shows, filters?: Filters) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <SearchProvider>
        <ShowSlider shows={list} filters={filters} />
      </SearchProvider>
    </NextIntlClientProvider>,
  );
}

const heading = () => screen.getByRole("heading", { level: 2 });
const next = () => screen.getByRole("button", { name: "Serie siguiente" });
const prev = () => screen.getByRole("button", { name: "Serie anterior" });
const picker = () => screen.getByRole("group", { name: "Elegí una serie" });

describe("ShowSlider", () => {
  it("starts on the first show", () => {
    renderSlider();
    expect(heading()).toHaveTextContent("1 El mentalista");
    expect(screen.getByRole("link", { name: "Ver detalle" })).toHaveAttribute(
      "href",
      "/es/shows/5920",
    );
    expect(
      screen.getByRole("button", { name: "Ver la 1: El mentalista" }),
    ).toHaveAttribute("aria-current", "true");
  });

  // However fast the results came, the ball shows its "?" before the poster
  it("shows the ball's question mark as part of the reveal", () => {
    renderSlider();
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("goes to the next show and back around", () => {
    renderSlider();
    fireEvent.click(next());
    expect(heading()).toHaveTextContent("2 Monk");
    expect(screen.getByRole("link", { name: "Ver detalle" })).toHaveAttribute(
      "href",
      "/es/shows/1695",
    );
    fireEvent.click(prev());
    fireEvent.click(prev());
    expect(heading()).toHaveTextContent("5 You");
  });

  it("jumps with the picker", () => {
    renderSlider();
    const buttons = within(picker()).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Ver la 4: Sherlock" }));
    expect(heading()).toHaveTextContent("4 Sherlock");
    const current = buttons.filter((b) => b.hasAttribute("aria-current"));
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAccessibleName("Ver la 4: Sherlock");
  });

  it("moves with the arrow keys inside the slider", () => {
    renderSlider();
    fireEvent.keyDown(next(), { key: "ArrowRight" });
    expect(heading()).toHaveTextContent("2 Monk");
    fireEvent.keyDown(next(), { key: "ArrowLeft" });
    expect(heading()).toHaveTextContent("1 El mentalista");
  });

  it("announces the show it moves to, not the first one", () => {
    const { container } = renderSlider();
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toBeEmptyDOMElement();
    fireEvent.click(next());
    expect(live).toHaveTextContent("2 de 5: Monk");
  });

  it("shows each show's reason, or its overview without one", () => {
    renderSlider([
      mentalista,
      { ...monk, why: "Un caso por episodio, con mucho humor." },
    ]);
    expect(screen.getByText("Sinopsis de El mentalista")).toBeInTheDocument();
    fireEvent.click(next());
    expect(
      screen.getByText("Un caso por episodio, con mucho humor."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sinopsis de Monk")).not.toBeInTheDocument();
  });

  describe("swipe on the ball", () => {
    function swipe(dx: number, dy: number) {
      const area = screen.getByTestId("ball-swipe");
      fireEvent.pointerDown(area, { clientX: 200, clientY: 300 });
      fireEvent.pointerUp(area, { clientX: 200 + dx, clientY: 300 + dy });
    }

    it("goes to the next show swiping to the left", () => {
      renderSlider();
      swipe(-60, 0);
      expect(heading()).toHaveTextContent("2 Monk");
      swipe(60, 0);
      expect(heading()).toHaveTextContent("1 El mentalista");
    });

    it("ignores short and vertical moves", () => {
      renderSlider();
      swipe(-20, 0);
      swipe(-10, 100);
      expect(heading()).toHaveTextContent("1 El mentalista");
    });
  });

  it("has no arrows or picker with one show", () => {
    renderSlider([mentalista]);
    expect(
      screen.queryByRole("button", { name: "Serie siguiente" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Elegí una serie" }),
    ).not.toBeInTheDocument();
  });

  it("wraps around with three shows", () => {
    renderSlider(shows.slice(0, 3));
    fireEvent.click(prev());
    expect(heading()).toHaveTextContent("3 Colombo");
  });

  it("survives a show without a poster", () => {
    renderSlider([mentalista, { ...monk, posterPath: null }]);
    fireEvent.click(screen.getByRole("button", { name: "Ver la 2: Monk" }));
    expect(heading()).toHaveTextContent("2 Monk");
  });

  it("asks again with a button after a text search", () => {
    renderSlider(shows, { include: [], exclude: [], maxRuntime: null });
    expect(
      screen.getByRole("button", { name: "Preguntar otra cosa" }),
    ).toBeInTheDocument();
  });

  it("asks again with a link to the start after a pill", () => {
    renderSlider();
    expect(
      screen.getByRole("link", { name: "Preguntar otra cosa" }),
    ).toHaveAttribute("href", "/es");
  });
});
