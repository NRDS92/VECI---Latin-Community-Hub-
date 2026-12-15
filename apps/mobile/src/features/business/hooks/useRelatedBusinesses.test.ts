import type { PublicBusiness } from "@ndrs92/contracts";
import { selectBusinessRecommendations } from "./useRelatedBusinesses";

jest.mock("../api/publicBusiness.api", () => ({}));

it("retains Similar priority, excludes the current business, deduplicates and caps both carousels", () => {
  const item = (id: string, category = "food") => ({ id, category }) as PublicBusiness;
  const similar = selectBusinessRecommendations([item("current"), item("one"), item("one"), item("two")], ["current"]);
  const city = selectBusinessRecommendations(
    [item("one"), item("current"), item("three"), item("four"), item("five", "services"),
      item("six"), item("seven"), item("eight"), item("nine")],
    ["current", ...similar.map(business => business.id)], true,
  );
  expect(similar.map(business => business.id)).toEqual(["one", "two"]);
  expect(city.map(business => business.id)).toEqual(["three", "five", "four", "six", "seven", "eight"]);
});
