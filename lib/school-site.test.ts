import { describe, expect, it } from "vitest";
import { schoolHost } from "./school-site";

describe("school host recognition", () => {
  const local = "http://localhost:3000";
  const hosted = "https://app.schoolsoft.example";

  it("accepts a school on the same local port or configured tenant domain", () => {
    expect(schoolHost("north-school.localhost:3000", local)).toEqual({
      subdomain: "north-school", origin: "http://north-school.localhost:3000",
    });
    expect(schoolHost("south.schoolsoft.example", hosted, "schoolsoft.example")).toEqual({
      subdomain: "south", origin: "https://south.schoolsoft.example",
    });
  });

  it("leaves service addresses and untrusted authorities outside school routing", () => {
    for (const host of ["localhost:3000", "admin.localhost:3000", "x.y.localhost:3000",
      "north.localhost:3001", "north.localhost:3000.example", "bad_label.localhost:3000"]) {
      expect(schoolHost(host, local)).toBeUndefined();
    }
    expect(schoolHost("south.vercel.app", "https://schoolsoft-dev.vercel.app", "vercel.app")).toBeUndefined();
    expect(schoolHost("app.schoolsoft.example", hosted, "schoolsoft.example")).toBeUndefined();
  });
});
