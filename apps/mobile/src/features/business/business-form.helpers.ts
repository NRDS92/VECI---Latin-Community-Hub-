import {
  BusinessCategorySchema, BusinessSubCategorySchema, CreateBusinessRequestSchema, UpdateBusinessRequestSchema,
  type CreateBusinessRequest, type OwnerBusiness,
} from "@ndrs92/contracts";
import type { BusinessErrors, BusinessFormValues, BusinessHours, BusinessLocation, ResolveAsset } from "./business-form.types";

export const businessCategories = BusinessCategorySchema.options;

// The contract exports flat enums. This relationship follows the Web form.
const parentCategory: Record<NonNullable<CreateBusinessRequest["subCategory"]>, CreateBusinessRequest["category"]> = {
  restaurant: "food", cafe: "food", bar: "food", bakery: "food", catering: "food",
  club: "entertainment", event_venue: "entertainment", event_organizer: "entertainment",
  cultural_center: "entertainment", dance_school: "entertainment",
  beauty_salon: "services", barbershop: "services", repair: "services", agency: "services",
  translator: "services", photographer: "services", freelancer: "services",
  latin_store: "shopping", supermarket: "shopping", clothing: "shopping", product_seller: "shopping",
  language_school: "education", academy: "education", private_teacher: "education",
  clinic: "health", gym: "health",
};
export function businessSubcategories(category: CreateBusinessRequest["category"]) {
  return BusinessSubCategorySchema.options.filter(option => parentCategory[option] === category);
}

export const galleryLimit = 8;
export const defaultInterval = { open: "09:00", close: "17:00" };
export function emptyBusinessHours(): BusinessHours {
  const closed = { isOpen: false, intervals: [] };
  return { monday: closed, tuesday: closed, wednesday: closed, thursday: closed,
    friday: closed, saturday: closed, sunday: closed };
}

function savedLocation({ location }: OwnerBusiness): BusinessLocation | undefined {
  if (!location.address || !location.country || !location.cityId || !location.coordinates) return undefined;
  return { address: location.address, country: location.country, cityId: location.cityId,
    latitude: location.coordinates.lat, longitude: location.coordinates.lng };
}

export function businessDraft(business?: OwnerBusiness): BusinessFormValues {
  const pricing = business?.profile.pricing;
  const documents = business?.documents.map(({ type, url, name }) => ({ type, asset: url, name })) ?? [];
  return {
    name: business?.name ?? "", description: business?.description ?? "",
    category: business?.category ?? "food", subCategory: business?.subCategory,
    profileImage: business?.images.profile, coverImage: business?.images.cover, gallery: business?.images.gallery ?? [],
    documents, location: business ? savedLocation(business) : undefined,
    contact: { website: business?.contact.website ?? "", instagram: business?.contact.instagram ?? "",
      email: business?.contact.email ?? "", whatsapp: business?.contact.whatsapp ?? "", phone: business?.contact.phone ?? "" },
    openingHours: business ? business.profile.openingHours : emptyBusinessHours(),
    pricing: { type: pricing?.type ?? "starting_at", amount: pricing?.amount?.toString() ?? "",
      min: pricing?.minAmount?.toString() ?? "", max: pricing?.maxAmount?.toString() ?? "", description: pricing?.description ?? "" },
    isLatinoOwned: business?.community.isLatinoOwned ?? true, countryOfOrigin: business?.community.countryOfOrigin ?? "",
    tags: business?.tags ?? [], languages: business?.profile.languages ?? [],
  };
}

export function completeLocation(location?: BusinessLocation): location is BusinessLocation {
  return Boolean(location?.address.trim() && location.cityId.trim() && location.country.trim() &&
    Number.isFinite(location.latitude) && Math.abs(location.latitude) <= 90 &&
    Number.isFinite(location.longitude) && Math.abs(location.longitude) <= 180);
}

function amount(value: string) {
  return value.trim() ? Number(value.trim().replace(",", ".")) : undefined;
}

function webAddress(value: string) {
  try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
}

export function validateBusiness(draft: BusinessFormValues, business?: OwnerBusiness, locationChanged = false): BusinessErrors {
  const errors: BusinessErrors = {};
  if (draft.name.trim().length < 2) errors.name = "invalid";
  if (!draft.profileImage) errors.profileImage = "required";
  if ((!business || locationChanged) && !completeLocation(draft.location)) errors.location = "required";
  if (draft.gallery.length > galleryLimit && draft.gallery.length > (business?.images.gallery.length ?? 0)) errors.gallery = "invalid";
  const { contact, pricing, openingHours } = draft;
  if (contact.email.trim() && contact.email !== business?.contact.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) errors.email = "invalid";
  if (contact.website.trim() && contact.website !== business?.contact.website && !webAddress(contact.website.trim())) errors.website = "invalid";
  const prices = (pricing.type === "range" ? [pricing.min, pricing.max] : [pricing.amount]).map(amount);
  if (prices.some(value => value !== undefined && (!Number.isFinite(value) || value < 0)) ||
      (prices[0] !== undefined && prices[1] !== undefined && prices[0] > prices[1])) errors.pricing = "invalid";
  if (openingHours && Object.values(openingHours).some(day => (day.intervals ?? []).some(interval =>
    ![interval.open, interval.close].every(time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)),
  ))) errors.openingHours = "invalid";
  if (draft.subCategory && parentCategory[draft.subCategory] !== draft.category &&
      (draft.category !== business?.category || draft.subCategory !== business?.subCategory)) errors.subCategory = "invalid";
  // A root field omitted from the update is retained by the server.
  if (business?.subCategory && !draft.subCategory && draft.category !== business.category) errors.subCategory = "required";
  return errors;
}

async function requestFields(draft: BusinessFormValues, resolve: ResolveAsset, business?: OwnerBusiness) {
  if (!draft.profileImage) throw new Error("Missing profile image");
  const { pricing } = draft;
  const money = pricing.type === "range"
    ? { minAmount: amount(pricing.min), maxAmount: amount(pricing.max) }
    : { amount: amount(pricing.amount) };
  const description = pricing.description.trim() || undefined;
  const profile = {
    ...business?.profile, services: business?.profile.services ?? [], specialties: business?.profile.specialties ?? [],
    serviceArea: business?.profile.serviceArea ?? [], languages: draft.languages, openingHours: draft.openingHours,
    pricing: description || Object.values(money).some(value => value !== undefined)
      ? { ...money, type: pricing.type, currency: "EUR", description } : undefined,
  };
  const profileImage = await resolve(draft.profileImage);
  const cover = draft.coverImage ? await resolve(draft.coverImage) : undefined;
  const gallery: string[] = [];
  for (const asset of draft.gallery) gallery.push(await resolve(asset));
  const documents = [];
  for (const { type, asset, name } of draft.documents) documents.push({ type, url: await resolve(asset), name });
  return {
    name: draft.name.trim(), description: draft.description.trim() || (business ? "" : undefined),
    category: draft.category, subCategory: draft.subCategory, providerType: business?.providerType ?? "business", profile,
    images: { profile: profileImage, cover, gallery }, documents,
    contact: Object.fromEntries(Object.entries(draft.contact).map(([field, value]) => [field, value.trim() || undefined])),
    community: { isLatinoOwned: draft.isLatinoOwned, countryOfOrigin: draft.countryOfOrigin.trim() || undefined },
    tags: draft.tags,
  };
}

export async function buildCreateBusinessRequest(draft: BusinessFormValues, resolve: ResolveAsset) {
  return CreateBusinessRequestSchema.parse({ ...await requestFields(draft, resolve), location: draft.location });
}

export async function buildUpdateBusinessRequest(
  draft: BusinessFormValues, business: OwnerBusiness, resolve: ResolveAsset, locationChanged: boolean,
) {
  return UpdateBusinessRequestSchema.parse({
    ...await requestFields(draft, resolve, business), ...(locationChanged ? { location: draft.location } : {}),
  });
}
