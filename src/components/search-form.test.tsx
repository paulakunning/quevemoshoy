import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchAction } from "@/app/[locale]/actions";
import type { Quota } from "@/lib/quota";
import type { SearchResult } from "@/lib/search";
import es from "@/messages/es.json";
import { HomeView } from "./home-view";
import { QuotaSync, SearchProvider } from "./search-provider";

// The Server Action is replaced by a fake: each test decides what it answers
vi.mock("@/app/[locale]/actions", () => ({ searchAction: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

// The provider shows its children (here, the idle home) until there is a result.
// With `quota`, the counter read on the server arrives too, like on the real page
function renderHome(quota?: Quota | null) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <SearchProvider>
        {quota !== undefined && <QuotaSync quota={quota} />}
        <HomeView state={{ kind: "idle" }} />
      </SearchProvider>
    </NextIntlClientProvider>,
  );
}

const field = () => screen.getByRole("textbox", { name: "Tu pregunta" });
const submitButton = () =>
  screen.getByRole("button", { name: "Revelar series" });

function type(value: string) {
  fireEvent.change(field(), { target: { value } });
}

describe("SearchForm", () => {
  it("has a labelled field of up to 200 characters", () => {
    renderHome();
    expect(field()).toHaveAttribute("maxLength", "200");
  });

  it("counts the characters", () => {
    renderHome();
    expect(screen.getByText("0/200")).toBeInTheDocument();
    type("hola");
    expect(screen.getByText("4/200")).toBeInTheDocument();
  });

  it.each([[""], ["   "]])(
    "disables the button when the field is %j",
    (value) => {
      renderHome();
      type(value);
      expect(submitButton()).toBeDisabled();
    },
  );

  it("sends the text and the language with Enter", async () => {
    vi.mocked(searchAction).mockResolvedValue({ status: "invalid_input" });
    renderHome();
    type("hola");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(searchAction).toHaveBeenCalledWith("hola", "es");
    await screen.findByText("Escribí un pedido de hasta 200 caracteres.");
  });

  it("doesn't send with Shift+Enter", () => {
    renderHome();
    type("hola");
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(searchAction).not.toHaveBeenCalled();
  });

  it("disables the form and says the ball is thinking while it waits", async () => {
    // The action answers only when the test calls `answer`
    let answer: (result: SearchResult) => void = () => {};
    vi.mocked(searchAction).mockReturnValue(
      new Promise((resolve) => (answer = resolve)),
    );
    renderHome();
    type("hola");
    fireEvent.click(submitButton());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "La bola está pensando…",
    );
    expect(field()).toBeDisabled();
    expect(submitButton()).toBeDisabled();

    // React 19 ties open async transitions together: one left waiting would hold up the next tests
    await act(async () => answer({ status: "invalid_input" }));
  });

  it("explains an invalid request next to the field", async () => {
    vi.mocked(searchAction).mockResolvedValue({ status: "invalid_input" });
    renderHome();
    type("hola");
    fireEvent.click(submitButton());

    await screen.findByText("Escribí un pedido de hasta 200 caracteres.");
    expect(field()).toHaveAccessibleDescription(
      expect.stringContaining("Escribí un pedido de hasta 200 caracteres."),
    );
  });
});

describe("SearchProvider", () => {
  it("goes back to the page under it when a pill is clicked", async () => {
    vi.mocked(searchAction).mockResolvedValue({
      status: "ok",
      shows: [
        {
          id: 1,
          name: "Dark",
          year: 2017,
          rating: 8.4,
          posterPath: null,
          overview: "",
          genreIds: [],
        },
      ],
      filters: { include: ["mystery"], exclude: [], maxRuntime: null },
      quota: { left: 4, global: false },
    });
    renderHome();
    type("misterio");
    fireEvent.click(submitButton());
    await screen.findByRole("heading", { level: 2, name: "1 Dark" });

    fireEvent.click(screen.getByRole("link", { name: "Misterio" }));

    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});

describe("quota counter", () => {
  it.each([[undefined], [null]])(
    "is hidden and leaves the field enabled when the server sends %j",
    (quota) => {
      renderHome(quota);
      expect(screen.queryByText(/búsquedas hoy/)).not.toBeInTheDocument();
      expect(field()).toBeEnabled();
    },
  );

  // So the line arriving late doesn't push the rest of the page
  it("keeps a place for the count before the server answers", () => {
    renderHome();
    const place = document.getElementById("search-quota");
    expect(place).toBeInTheDocument();
    expect(place).toBeEmptyDOMElement();
    expect(field().getAttribute("aria-describedby")).not.toContain(
      "search-quota",
    );
  });

  it("says how many searches are left and is read with the field", () => {
    renderHome({ left: 3, global: false });
    expect(
      screen.getByText("Te quedan 3 de 5 búsquedas hoy"),
    ).toBeInTheDocument();
    expect(field()).toHaveAccessibleDescription(
      expect.stringContaining("Te quedan 3 de 5 búsquedas hoy"),
    );
  });

  it("uses the singular for the last one", () => {
    renderHome({ left: 1, global: false });
    expect(
      screen.getByText("Te queda 1 de 5 búsquedas hoy"),
    ).toBeInTheDocument();
  });

  it("disables the field and the button at 0", () => {
    renderHome({ left: 0, global: false });
    expect(
      screen.getByText("Te quedan 0 de 5 búsquedas hoy"),
    ).toBeInTheDocument();
    expect(field()).toBeDisabled();
    expect(submitButton()).toBeDisabled();
  });

  it("says nobody has searches left at the global ceiling", () => {
    renderHome({ left: 0, global: true });
    expect(
      screen.getByText("Hoy no quedan búsquedas para nadie"),
    ).toBeInTheDocument();
    expect(field()).toBeDisabled();
  });

  it("goes down with the count a search returns", async () => {
    vi.mocked(searchAction).mockResolvedValue({
      status: "ai_error",
      quota: { left: 4, global: false },
    });
    renderHome({ left: 5, global: false });
    type("misterio");
    fireEvent.click(submitButton());

    expect(
      await screen.findByText("Te quedan 4 de 5 búsquedas hoy"),
    ).toBeInTheDocument();
  });

  it("keeps a search's count over the one read when the page loaded", async () => {
    vi.mocked(searchAction).mockResolvedValue({
      status: "ai_error",
      quota: { left: 2, global: false },
    });
    renderHome({ left: 3, global: false });
    type("misterio");
    fireEvent.click(submitButton());
    await screen.findByText("Te quedan 2 de 5 búsquedas hoy");

    // Leaving the result shows the page under it again, with the count it loaded with
    fireEvent.click(screen.getByRole("link", { name: "Misterio" }));

    expect(
      screen.getByText("Te quedan 2 de 5 búsquedas hoy"),
    ).toBeInTheDocument();
  });
});
