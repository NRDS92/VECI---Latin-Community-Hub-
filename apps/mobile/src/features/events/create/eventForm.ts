import { CreateEventRequestSchema, type AvailableEventOrganizer, type CreateEventRequest } from "@ndrs92/contracts";
import { eventContactLinks, webUrl } from "../screens/eventDetail.model";
import type { eventFormCopy } from "./copy";

export const categories = CreateEventRequestSchema.shape.category.options;
export type EventLocation = { city: string; address: string; latitude: number; longitude: number };
export type EventDraft = {
  title: string; description: string; category: CreateEventRequest["category"]; images: string[];
  start?: Date; end?: Date; location?: EventLocation; paid: boolean; amount: string; ticket: string;
  contact: { website: string; instagram: string; whatsapp: string }; links: NonNullable<CreateEventRequest["links"]>;
  notes: string[];
};
export const blankDraft: EventDraft = {
  title: "", description: "", category: "culture", images: [], paid: false, amount: "", ticket: "",
  contact: { website: "", instagram: "", whatsapp: "" }, links: [], notes: [],
};
export type FieldErrors = Partial<Record<keyof EventDraft, keyof ReturnType<typeof eventFormCopy>>>;

export function eligibleOrganizer(organizers: AvailableEventOrganizer[], selected?: string, preferred?: string) {
  return organizers.find(item => organizerKey(item) === selected)
    ?? organizers.find(item => organizerKey(item) === preferred)
    ?? (organizers.length === 1 ? organizers[0] : undefined);
}

export const organizerKey = (item: AvailableEventOrganizer) => item.type + ":" + item.id;

export function httpsUrl(value: string) {
  const validated = webUrl(value);
  return validated?.startsWith("https://") ? validated : undefined;
}

export function validateDraft(draft: EventDraft, now = Date.now()): FieldErrors {
  const errors: FieldErrors = {};
  if (draft.title.trim().length < 3 || draft.title.trim().length > 160) errors.title = "titleInvalid";
  if (!draft.description.trim()) errors.description = "required";
  if (!draft.images.length) errors.images = "imageRequired";
  if (!draft.start || !(draft.start.getTime() > now)) errors.start = "dateInvalid";
  if (draft.end && (!draft.start || !(draft.end.getTime() > draft.start.getTime()))) errors.end = "rangeInvalid";
  const point = draft.location;
  if (!point?.city.trim() || !point.address.trim() || !Number.isFinite(point.latitude) ||
      !Number.isFinite(point.longitude) || Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) errors.location = "addressInvalid";
  if (draft.paid && (!/^\d+(?:[.,]\d+)?$/.test(draft.amount.trim()) || !Number.isFinite(Number(draft.amount.trim().replace(",", "."))))) errors.amount = "priceInvalid";
  if (draft.paid && draft.ticket.trim() && !httpsUrl(draft.ticket)) errors.ticket = "urlInvalid";
  for (const [field, value] of Object.entries(draft.contact)) {
    if (value.trim() && !eventContactLinks({ [field]: value }, undefined).length) errors.contact = "contactInvalid";
  }
  return errors;
}

export function eventRequest(draft: EventDraft, organizer: AvailableEventOrganizer, uploadedImages: string[], ticketLabel: string): CreateEventRequest {
  if (!draft.start || !draft.location) throw new Error("Missing required event fields");
  const ticket = draft.paid && httpsUrl(draft.ticket);
  return {
    title: draft.title.trim(), description: draft.description.trim(), category: draft.category,
    images: uploadedImages, eventType: organizer.type === "business" ? "official" : "community",
    organizer: { type: organizer.type, id: organizer.id }, cityId: draft.location.city, address: draft.location.address,
    latitude: draft.location.latitude, longitude: draft.location.longitude,
    dateStart: draft.start.toISOString(), dateEnd: draft.end?.toISOString(),
    price: draft.paid ? { type: "paid", amount: Number(draft.amount.trim().replace(",", ".")), currency: "EUR" }
      : { type: "free", currency: "EUR" },
    contact: { website: draft.contact.website.trim(), instagram: draft.contact.instagram.trim(), whatsapp: draft.contact.whatsapp.trim() },
    links: [...(ticket ? [{ label: ticketLabel, url: ticket }] : []), ...draft.links],
    goodToKnow: draft.notes,
  };
}
