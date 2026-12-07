import { describe, expect, it } from "vitest";
import { organizationInput, overviewKey, slugSchema } from "./contracts";

describe("organization contracts", () => {
  it("normalizes a valid organization name", () => {
    expect(organizationInput.parse({ name: "  North School ", slug: "north-school" }))
      .toEqual({ name: "North School", slug: "north-school" });
  });

  it.each(["../other", "space slug", "-start", "end-", "ABC", "ab"])(
    "rejects invalid slugs such as %s",
    (slug) => expect(slugSchema.safeParse(slug).success).toBe(false),
  );

  it("keeps cached data scoped by user and organization", () => {
    expect(overviewKey("user-1", "north")).not.toEqual(overviewKey("user-1", "south"));
    expect(overviewKey("user-1", "north")).not.toEqual(overviewKey("user-2", "north"));
  });
});
