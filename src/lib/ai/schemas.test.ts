import { describe, expect, it } from "vitest";
import { filtersSchema, picksSchema } from "./schemas";

describe("filtersSchema", () => {
  it.each([
    [{ include: ["mystery"], exclude: ["horror"], maxRuntime: 30 }],
    [{ include: [], exclude: [], maxRuntime: null }],
  ])("accepts %j", (filters) => {
    expect(filtersSchema.parse(filters)).toEqual(filters);
  });

  it.each([
    [
      "a genre outside the list",
      { include: ["anime"], exclude: [], maxRuntime: null },
    ],
    [
      "4 genres in include",
      {
        include: ["action", "comedy", "drama", "war"],
        exclude: [],
        maxRuntime: null,
      },
    ],
    ["a runtime of 0", { include: [], exclude: [], maxRuntime: 0 }],
    ["a runtime of 181", { include: [], exclude: [], maxRuntime: 181 }],
    ["a runtime of 30.5", { include: [], exclude: [], maxRuntime: 30.5 }],
    ["an object without exclude", { include: [], maxRuntime: null }],
  ])("rejects %s", (_, filters) => {
    expect(filtersSchema.safeParse(filters).success).toBe(false);
  });
});

describe("picksSchema", () => {
  const pick = { id: 19885, why: "Casos cortos de detectives." };

  it("accepts up to 5 picks", () => {
    const picks = { picks: [1, 2, 3, 4, 5].map((id) => ({ ...pick, id })) };
    expect(picksSchema.parse(picks)).toEqual(picks);
  });

  it.each([
    ["6 picks", { picks: [1, 2, 3, 4, 5, 6].map((id) => ({ ...pick, id })) }],
    [
      "a reason of 201 characters",
      { picks: [{ ...pick, why: "a".repeat(201) }] },
    ],
    ["an empty reason", { picks: [{ ...pick, why: "" }] }],
  ])("rejects %s", (_, picks) => {
    expect(picksSchema.safeParse(picks).success).toBe(false);
  });
});
