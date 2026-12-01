import { describe, expect, it } from "vitest";
import { getSafeInstagramUrl } from "@/features/freelancers/contact-links";

describe("Freelancer contact link safety", () => {
  it("converts a handle to the canonical Instagram profile URL", () => {
    expect(getSafeInstagramUrl("@maria.garcia_7")).toBe("https://www.instagram.com/maria.garcia_7/");
  });

  it("accepts an HTTPS Instagram profile URL", () => {
    expect(getSafeInstagramUrl("https://instagram.com/maria/")).toBe("https://instagram.com/maria/");
  });

  it.each(["http://instagram.com/maria", "https://evil.example/maria", "https://instagram.com.evil.example/maria", "not a handle!"])(
    "rejects unsafe or malformed Instagram values: %s",
    (value) => expect(getSafeInstagramUrl(value)).toBeUndefined(),
  );
});
