import type { CreateBusinessRequest } from "@ndrs92/contracts";

type Profile = NonNullable<CreateBusinessRequest["profile"]>;
export type BusinessHours = NonNullable<Profile["openingHours"]>;
export type BusinessLocation = CreateBusinessRequest["location"];
export type BusinessDocument = NonNullable<CreateBusinessRequest["documents"]>[number];
export type LocalAsset = { uri: string; name: string; type: string };
export type BusinessAsset = string | LocalAsset;
export type ContactField = keyof NonNullable<CreateBusinessRequest["contact"]>;

export type BusinessFormValues = {
  name: string;
  description: string;
  category: CreateBusinessRequest["category"];
  subCategory?: CreateBusinessRequest["subCategory"];
  profileImage?: BusinessAsset;
  coverImage?: BusinessAsset;
  gallery: BusinessAsset[];
  documents: (Omit<BusinessDocument, "url"> & { asset: BusinessAsset })[];
  location?: BusinessLocation;
  contact: Record<ContactField, string>;
  openingHours?: BusinessHours;
  pricing: { type: NonNullable<Profile["pricing"]>["type"]; amount: string; min: string; max: string; description: string };
  isLatinoOwned: boolean;
  countryOfOrigin: string;
  tags: string[];
  languages: string[];
};

export type BusinessFormField = keyof BusinessFormValues | ContactField;
export type BusinessErrors = Partial<Record<BusinessFormField, "required" | "invalid">>;
export type BusinessFormPatch = (values: Partial<BusinessFormValues>) => void;
export type ResolveAsset = (asset: BusinessAsset) => Promise<string>;
