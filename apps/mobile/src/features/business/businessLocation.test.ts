import { businessDirections } from "./businessLocation";

it("encodes the actual coordinate destination and lets Google Maps choose the origin", () => {
  const url = new URL(businessDirections({ lat: 50.947, lng: 6.918 }, "Ignored")!);
  expect(url.searchParams.get("destination")).toBe("50.947,6.918");
  expect(url.searchParams.get("travelmode")).toBe("driving");
  expect(url.searchParams.get("dir_action")).toBe("navigate");
  expect(url.searchParams.has("origin")).toBe(false);
});

it("uses the supplied address when coordinates are missing and omits unavailable destinations", () => {
  expect(businessDirections(undefined, "Köln & Umgebung")).toContain("K%C3%B6ln%20%26%20Umgebung");
  expect(businessDirections(undefined, " ")).toBeUndefined();
});
