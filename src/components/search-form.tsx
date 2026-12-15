"use client";

import { useTranslations } from "next-intl";
import { IP_DAILY_LIMIT } from "@/lib/quota";
import { useSearch } from "./search-provider";

// searchByText checks the same limit on the server
const MAX_LENGTH = 200;

export function SearchForm() {
  const t = useTranslations("Search");
  const { text, setText, result, pending, submit, fieldRef, quota } =
    useSearch();
  const invalid = result?.status === "invalid_input";
  const noneLeft = quota?.left === 0;
  const canSubmit = text.trim().length > 0 && !pending && !noneLeft;

  return (
    // One box: the field on top and, under it, the counts and the button.
    // The outline goes on the box, which is what looks like the field
    <form
      className="mt-6 rounded-3xl border border-border bg-card p-3 text-left has-[textarea:focus]:outline-2 has-[textarea:focus]:outline-ring lg:p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) submit();
      }}
    >
      <label
        htmlFor="search-text"
        // The subtitle above already asks the question
        className="sr-only"
      >
        {t("label")}
      </label>
      <textarea
        ref={fieldRef}
        id="search-text"
        rows={2}
        maxLength={MAX_LENGTH}
        value={text}
        disabled={pending || noneLeft}
        placeholder={t("placeholder")}
        aria-invalid={invalid || undefined}
        aria-describedby={[
          "search-count",
          quota && "search-quota",
          invalid && "search-invalid",
        ]
          .filter(Boolean)
          .join(" ")}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Enter sends, Shift+Enter makes a new line. While composing
          // (accents with some keyboards), Enter only confirms the letter
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="w-full resize-none bg-transparent px-1 text-base placeholder:text-muted-foreground/70 focus:outline-none disabled:opacity-50 lg:text-lg"
      />
      {invalid && (
        <p id="search-invalid" className="mt-1 px-1 text-sm text-destructive">
          {t("invalid")}
        </p>
      )}
      {/* Tall enough for the count, the quota on two lines and the button: nothing moves when the quota arrives */}
      <div className="mt-2 flex min-h-12 items-end justify-between gap-3">
        <p className="flex min-w-0 flex-col px-1 text-xs text-muted-foreground">
          <span id="search-count">
            {text.length}/{MAX_LENGTH}
          </span>
          {/* Always there, so the count arriving from the server pushes nothing */}
          <span id="search-quota" className="min-h-4">
            {quota &&
              (quota.global === true && quota.left === 0
                ? t("quotaGlobal")
                : t("quota", { left: quota.left, max: IP_DAILY_LIMIT }))}
          </span>
        </p>
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex h-11 shrink-0 items-center justify-center rounded-full bg-primary px-5 font-display font-bold text-primary-foreground transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[.97] disabled:opacity-40"
        >
          {t("submit")}
        </button>
      </div>
    </form>
  );
}

// "Ask something else": a button after a text search, a link to the start after a pill
export const askAgainClass =
  "flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-display font-bold text-primary-foreground transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[.97] lg:w-auto";

// At the end of a text result: back to the form, with the focus in the field
export function AskAgainButton() {
  const t = useTranslations("Search");
  const { askAgain } = useSearch();

  return (
    <button type="button" onClick={askAgain} className={askAgainClass}>
      {t("again")}
    </button>
  );
}
