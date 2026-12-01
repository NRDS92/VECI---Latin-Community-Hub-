import { getSafeInstagramUrl } from "./contact-links";

describe("Freelancer contact links", () => {
  it("builds Instagram URLs from handles", () => {
    expect(getSafeInstagramUrl("@maria.garcia")).toBe("https://www.instagram.com/maria.garcia/");
  });

  it("accepts only secure Instagram hosts for full profile URLs", () => {
    expect(getSafeInstagramUrl("https://instagram.com/maria")).toBe("https://instagram.com/maria");
    expect(getSafeInstagramUrl("https://evil.example/maria")).toBeUndefined();
    expect(getSafeInstagramUrl("http://instagram.com/maria")).toBeUndefined();
  });
});
