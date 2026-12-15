import { api } from "../../api/clients";
import { createBusiness, updateBusiness } from "./api/business.api";
import { BusinessSubCategorySchema, CreateBusinessRequestSchema, OwnerBusinessSchema } from "@ndrs92/contracts";
import { businessCategories, businessDraft, businessSubcategories, buildCreateBusinessRequest,
  buildUpdateBusinessRequest, validateBusiness } from "./business-form.helpers";

const ownerBusiness = OwnerBusinessSchema.parse({
  _id: "business-1", slug: "la-casa", name: "La Casa", providerType: "business", category: "food",
  profile: { services: ["catering"], specialties: ["arepas"], languages: ["es", "de"], serviceArea: ["cologne"] },
  images: { profile: "profile-old.jpg", cover: "cover.jpg", gallery: ["one.jpg", "two.jpg"] },
  documents: [{ type: "menu", url: "menu-old.pdf" }, { type: "catalog", url: "catalog.pdf" }],
  location: { address: "Old address", cityId: "cologne", country: "Germany", coordinates: { lat: 50.8, lng: 6.8 } },
  contact: { email: "owner@example.test", phone: "old", website: "https://example.test", instagram: "old", whatsapp: "+49111" },
  community: { isLatinoOwned: false, countryOfOrigin: "Chile" }, tags: ["latin", "food"],
  priceRange: "$$$", languages: ["es"], isLatinoOwned: false,
  rating: { average: 4.5, count: 8 }, likesCount: 0, followersCount: 0, eventsCount: 0,
  verification: { status: "unverified", checks: { identity: false, contact: false, activity: false } },
  isFeatured: false, status: "active", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
});

const image = { uri: "file:///image.png", name: "image.png", type: "image/png" };
const location = { address: "Address", cityId: "Cologne", country: "Germany", latitude: 50.9, longitude: 6.9 };
const resolve = (asset: string | typeof image) => Promise.resolve(typeof asset === "string" ? asset : "https://cdn.test/" + asset.name);

it("uses the complete shared category and subcategory inventory", () => {
  expect(businessCategories.flatMap(businessSubcategories).sort()).toEqual([...BusinessSubCategorySchema.options].sort());
});

it("serializes the complete Web form with separate assets, ordered gallery, PDFs, pricing and overnight hours", async () => {
  const draft = businessDraft();
  const hours = { ...draft.openingHours!, monday: { isOpen: true,
    intervals: [{ open: "09:00", close: "12:00" }, { open: "21:00", close: "01:00" }] } };
  const input = {
    ...draft, name: " La Casa ", profileImage: image, coverImage: "https://cdn.test/cover.jpg",
    documents: [{ type: "catalog" as const, asset: "https://cdn.test/doc.pdf", name: "Catalog" }],
    gallery: ["https://cdn.test/second.jpg", "https://cdn.test/first.jpg"], location, openingHours: hours,
    contact: { email: "hello@example.com", website: "https://example.com", instagram: "@cafe", phone: "+49123", whatsapp: "+49456" },
    languages: ["es", "de"], tags: ["latin"], isLatinoOwned: false, countryOfOrigin: "Chile",
    pricing: { type: "range" as const, min: "5,50", max: "12", amount: "", description: "Approximate" },
  };
  expect(validateBusiness(input)).toEqual({});
  const payload = await buildCreateBusinessRequest(input, resolve);
  expect(CreateBusinessRequestSchema.safeParse(payload).success).toBe(true);
  expect(payload).toMatchObject({
    name: "La Casa", location, images: { profile: "https://cdn.test/image.png", cover: input.coverImage, gallery: input.gallery },
    documents: [{ type: "catalog", name: "Catalog", url: "https://cdn.test/doc.pdf" }],
    contact: input.contact, tags: input.tags, community: { isLatinoOwned: false, countryOfOrigin: "Chile" },
    profile: { languages: input.languages, openingHours: hours,
      pricing: { type: "range", currency: "EUR", minAmount: 5.5, maxAmount: 12 } },
  });
});

it("validates the required fields, price, contact format, and coordinates before upload", () => {
  const draft = businessDraft();
  expect(validateBusiness(draft)).toMatchObject({ name: "invalid", profileImage: "required", location: "required" });
  expect(validateBusiness({ ...draft, location: { ...location, longitude: Infinity },
    pricing: { ...draft.pricing, type: "range", min: "20", max: "6" },
    contact: { ...draft.contact, email: "invalid", website: "javascript:alert(1)" },
  })).toMatchObject({ location: "required", pricing: "invalid", email: "invalid", website: "invalid" });
});

it("preserves owner-only fields and omits unchanged location and legacy tier during updates", async () => {
  const draft = businessDraft(ownerBusiness);
  const payload = await buildUpdateBusinessRequest({ ...draft, profileImage: image }, ownerBusiness, resolve, false);
  expect(payload).toMatchObject({
    profile: { services: ["catering"], languages: ["es", "de"], specialties: ["arepas"], serviceArea: ["cologne"] },
    images: { profile: "https://cdn.test/image.png", cover: "cover.jpg", gallery: ["one.jpg", "two.jpg"] },
    contact: ownerBusiness.contact, community: ownerBusiness.community, tags: ownerBusiness.tags,
  });
  expect(payload).not.toHaveProperty("location");
  expect(payload).not.toHaveProperty("priceRange");
  expect((await buildUpdateBusinessRequest({ ...draft, location }, ownerBusiness, resolve, true)).location).toEqual(location);
});

it("allows edits on legacy businesses with incomplete locations until a location edit is attempted", () => {
  const legacy = { ...ownerBusiness, location: { cityId: "Cologne" } };
  const draft = businessDraft(legacy);
  expect(validateBusiness(draft, legacy)).not.toHaveProperty("location");
  expect(validateBusiness(draft, legacy, true).location).toBe("required");
});

it("propagates upload failure so no Business mutation can be sent with a partial payload", async () => {
  await expect(buildCreateBusinessRequest({ ...businessDraft(), profileImage: image }, async () => {
    throw new Error("upload failed");
  })).rejects.toThrow("upload failed");
});
jest.mock("../../api/clients", () => ({ api: { post: jest.fn(), put: jest.fn() } }));

it("sends authenticated Create and Update through the existing routes with no automatic retry", async () => {
  const post = jest.mocked(api.post);
  const put = jest.mocked(api.put);
  post.mockResolvedValue({ data: { success: true, data: ownerBusiness } });
  put.mockResolvedValue({ data: { success: true, data: ownerBusiness } });
  const draft = { ...businessDraft(), name: "La Casa", profileImage: image, location };
  await expect(createBusiness(await buildCreateBusinessRequest(draft, resolve))).resolves.toMatchObject({ _id: ownerBusiness._id });
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith("/business", expect.objectContaining({ name: "La Casa" }), expect.objectContaining({ _retry: true }));
  await updateBusiness({ id: ownerBusiness._id, data: await buildUpdateBusinessRequest(businessDraft(ownerBusiness), ownerBusiness, resolve, false) });
  expect(put).toHaveBeenCalledWith("/business/" + ownerBusiness._id, expect.not.objectContaining({ location: expect.anything() }),
    expect.objectContaining({ _retry: true }));
  post.mockRejectedValueOnce(new Error("network unavailable"));
  await expect(createBusiness(await buildCreateBusinessRequest(draft, resolve))).rejects.toThrow("network unavailable");
  expect(post).toHaveBeenCalledTimes(2);
});
