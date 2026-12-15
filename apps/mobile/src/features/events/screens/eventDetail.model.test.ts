import { eventContactLinks, eventCoordinates, eventImages, eventPrice, eventTicket } from "./eventDetail.model";

it("shows only supplied admission data and formats prices including a supplied zero", () => {
  expect(eventPrice(undefined, "en", "Free", "Paid")).toBeUndefined();
  expect(eventPrice({ type: "free", currency: "EUR" }, "en", "Free", "Paid")).toBe("Free");
  expect(eventPrice({ type: "paid", currency: "EUR" }, "en", "Free", "Paid")).toBe("Paid");
  expect(eventPrice({ type: "paid", amount: 0, currency: "EUR" }, "en", "Free", "Paid")).toBe("€0.00");
});

it("uses valid ticket links and keeps ordinary or invalid links out of the ticket action", () => {
  expect(eventTicket({ links: [
    { label: "Website", url: "https://example.test/" },
    { label: "Tickets", url: "javascript:alert(1)" },
  ] })).toBeUndefined();
  expect(eventTicket({ links: [{ label: "Comprar entradas", url: "https://example.test/tickets" }] })).toBe("https://example.test/tickets");
});

it("maps valid contact methods and removes duplicate ticket actions", () => {
  expect(eventContactLinks({ phone: "+49 (30) 1234567", instagram: "@veci", email: "hello@example.test", whatsapp: "bad",
    website: "javascript:alert(1)" }, [{ label: "Tickets", url: "https://example.test/tickets" }], "https://example.test/tickets")
    .map(({ url }) => url)).toEqual(["https://www.instagram.com/veci", "mailto:hello@example.test", "tel:+49301234567"]);
  expect(eventContactLinks(undefined, undefined)).toEqual([]);
});

it("keeps unique supplied images and validates coordinates without deriving a location", () => {
  expect(eventImages(["bad", { uri: "https://example.test/cover" }, "https://example.test/cover"])).toEqual(["https://example.test/cover"]);
  expect(eventCoordinates({ coordinates: [0, 51] })).toEqual({ lat: 51, lng: 0 });
  expect(eventCoordinates({ coordinates: [0, 0] })).toBeUndefined();
  expect(eventCoordinates({ coordinates: [1, 180] })).toBeUndefined();
});
