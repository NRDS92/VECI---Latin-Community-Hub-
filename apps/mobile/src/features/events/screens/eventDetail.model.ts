import type { PublicEvent } from "@ndrs92/contracts";

export type EventDetail = {
  _id?: string;
  title: string;
  description?: string;
  category?: string;
  eventType?: string;
  cityId?: string;
  address?: string;
  dateStart?: string;
  dateEnd?: string;
  images?: (string | { url?: string; uri?: string })[];
  organizer?: PublicEvent["organizer"];
  createdBy?: { name?: string; profileImage?: string };
  businessId?: { name?: string; images?: { profile?: string } } | string;
  location?: { coordinates?: [number, number] | { lat?: number; lng?: number } };
  price?: PublicEvent["price"];
  links?: PublicEvent["links"];
  contact?: Partial<Record<"website" | "instagram" | "whatsapp" | "email" | "phone", string>>;
  ticketUrl?: string;
  goodToKnow?: string[];
  userContext?: { isAttending?: boolean; isFavorite?: boolean } | null;
};

export function webUrl(value?: string) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return undefined;
  try {
    const url = new URL(value.trim());
    return url.hostname && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function eventImages(images: EventDetail["images"]) {
  const values = Array.isArray(images) ? images : [];
  return [...new Set(values.flatMap(image => {
    const uri = webUrl(typeof image === "string" ? image : image?.url ?? image?.uri);
    return uri ? [uri] : [];
  }))];
}

export function eventTicket(event: Pick<EventDetail, "ticketUrl" | "links">) {
  const explicit = webUrl(event.ticketUrl);
  if (explicit) return explicit;
  return (Array.isArray(event.links) ? event.links : []).flatMap(link => {
    if (!link || !/\b(?:tickets?|entradas?|boletos?|eintrittskarten?|kartenverkauf)\b/i.test(link.label)) return [];
    const url = webUrl(link.url);
    return url ? [url] : [];
  })[0];
}

function phoneNumber(value?: string) {
  const cleaned = value?.trim().replace(/[\s()-]/g, "");
  return cleaned && /^\+?[0-9]{7,15}$/.test(cleaned) ? cleaned : undefined;
}

export function eventContactLinks(contact: EventDetail["contact"], links: EventDetail["links"], ticket?: string) {
  const instagramHandle = contact?.instagram?.trim().replace(/^@/, "");
  const instagramUrl = webUrl(contact?.instagram);
  const instagramHost = instagramUrl && new URL(instagramUrl).hostname;
  const instagram = instagramHost === "instagram.com" || instagramHost === "www.instagram.com" ? instagramUrl
    : instagramHandle && /^[\w.]{1,30}$/.test(instagramHandle) ? "https://www.instagram.com/" + instagramHandle : undefined;
  const phone = phoneNumber(contact?.phone);
  const whatsapp = phoneNumber(contact?.whatsapp);
  const whatsappUrl = webUrl(contact?.whatsapp);
  const whatsappHost = whatsappUrl && new URL(whatsappUrl).hostname;
  const email = contact?.email?.trim().replace(/^mailto:/i, "");
  const channels = [
    { key: "instagram", url: instagram },
    { key: "email", url: email && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email) ? "mailto:" + email : undefined },
    { key: "whatsapp", url: whatsapp ? "https://wa.me/" + whatsapp.replace(/^\+/, "")
      : whatsappHost === "wa.me" || whatsappHost === "api.whatsapp.com" ? whatsappUrl : undefined },
    { key: "phone", url: phone && "tel:" + phone },
    { key: "website", url: webUrl(contact?.website) },
    ...(Array.isArray(links) ? links : []).flatMap(link => link ? [{ key: "link", label: link.label?.trim(), url: webUrl(link.url) }] : []),
  ];
  const seen = new Set([ticket]);
  return channels.flatMap(channel => {
    if (!channel.url || seen.has(channel.url)) return [];
    seen.add(channel.url);
    return [{ ...channel, url: channel.url }];
  });
}

export function eventCoordinates(location?: EventDetail["location"]) {
  const pair = location?.coordinates;
  const lat = Array.isArray(pair) ? pair[1] : pair?.lat;
  const lng = Array.isArray(pair) ? pair[0] : pair?.lng;
  return typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0) ? { lat, lng } : undefined;
}

export function staticMapPreview({ lat, lng }: { lat: number; lng: number }) {
  const point = lng + "," + lat;
  return "https://static-maps.yandex.ru/1.x/?lang=en-US&ll=" + point + "&z=15&size=650,300&l=map&pt=" + point + ",pm2rdm";
}

export function eventPlace(address?: string, city?: string) {
  const street = address?.trim();
  const locality = city?.trim();
  if (!street || !locality) return street || locality;
  return street.toLowerCase().includes(locality.toLowerCase()) ? street : street + " · " + locality;
}

export function eventPrice(price: EventDetail["price"], locale: string, free: string, paid: string) {
  if (price?.type === "free") return free;
  if (price?.type !== "paid") return undefined;
  return typeof price.amount === "number" && Number.isFinite(price.amount) && price.amount >= 0 && price.currency === "EUR"
    ? new Intl.NumberFormat(locale, { style: "currency", currency: price.currency }).format(price.amount) : paid;
}
