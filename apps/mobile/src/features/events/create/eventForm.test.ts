import { CreateEventRequestSchema, type AvailableEventOrganizer } from "@ndrs92/contracts";
import { blankDraft, eligibleOrganizer, eventRequest, validateDraft, type EventDraft } from "./eventForm";

const business: AvailableEventOrganizer = { id: "b", type: "business", name: "Business", slug: "business" };
const community: AvailableEventOrganizer = { id: "c", type: "community", name: "Community", slug: "community" };
const start = new Date("2031-02-01T10:00:00Z");
const base: EventDraft = {
  ...blankDraft, title: "Test event", description: "Test description", images: ["file:///event.jpg"], start,
  location: { city: "Cologne", address: "Cologne, Germany", latitude: 50.93, longitude: 6.95 },
};

it("blocks empty eligibility, ignores foreign organizer IDs, and requires a choice for multiple authorized results", () => {
  expect(eligibleOrganizer([], "business:b")).toBeUndefined();
  expect(eligibleOrganizer([business, community], "community:foreign")).toBeUndefined();
  expect(eligibleOrganizer([business])).toBe(business);
  expect(eligibleOrganizer([business, community], undefined, "community:c")).toBe(community);
  expect(eligibleOrganizer([business, community], "business:b", "community:c")).toBe(business);
});

it.each([[business, "official"], [community, "community"]] as const)("derives the canonical organizer and event type", (organizer, type) => {
  const request = eventRequest(base, organizer, ["https://example.test/event.jpg"], "Tickets");
  expect(CreateEventRequestSchema.safeParse(request).success).toBe(true);
  expect(request).toMatchObject({ eventType: type, organizer: { type: organizer.type, id: organizer.id },
    price: { type: "free", currency: "EUR" }, longitude: 6.95 });
  expect(request).not.toHaveProperty("businessId");
});

it("serializes paid EUR amounts, HTTPS tickets and end time and omits the ticket field for free admission", () => {
  const paid = { ...base, paid: true, amount: "12,50", ticket: "https://example.test/tickets", end: new Date("2031-02-01T12:00:00Z") };
  expect(validateDraft(paid, start.getTime() - 10_000)).toEqual({});
  const request = eventRequest(paid, business, ["https://example.test/event.jpg"], "Tickets");
  expect(request).toMatchObject({ price: { type: "paid", amount: 12.5, currency: "EUR" },
    links: [{ label: "Tickets", url: "https://example.test/tickets" }], dateEnd: paid.end.toISOString() });
  expect(eventRequest({ ...paid, paid: false }, business, [], "Tickets").links).toEqual([]);
});

it("returns localized field keys for invalid dates, location, images, unsafe links, and paid amounts", () => {
  expect(validateDraft({ ...base, start, end: start, location: undefined,
    images: [], paid: true, amount: "-1", ticket: "http://example.test" }, start.getTime())).toMatchObject({
    start: "dateInvalid", end: "rangeInvalid", location: "addressInvalid", images: "imageRequired", amount: "priceInvalid", ticket: "urlInvalid",
  });
});
