"use client";

import { useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { useTranslations } from "next-intl";
import type { CreateFreelancerRequest, OwnerFreelancer, FreelancerCategory, FreelancerServiceMode, UpdateFreelancerRequest } from "@ndrs92/contracts";
import { CreateFreelancerRequestSchema, UpdateFreelancerRequestSchema } from "@ndrs92/contracts";
import { Link } from "@/i18n/navigation";
import CitySelector from "@/components/ui/citySelector/CitySelector";
import ImageUpload from "@/components/upload/ImageUpload";
import MultipleImageUpload from "@/components/upload/MultipleImageUpload";
import { freelancerService } from "@/features/freelancers/freelancer.service";
import { getApiError } from "@/lib/api/apiError";

const categories: FreelancerCategory[] = ["home_services", "repair", "design_creative", "beauty_wellness", "photography", "education_tutoring", "translation", "gardening", "crafts_products", "pet_care", "childcare", "consulting", "other"];
const modes: FreelancerServiceMode[] = ["online", "at_home", "mobile", "on_site"];
const split = (value: string) => value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
const join = (value?: string[]) => value?.join(", ") ?? "";

export default function FreelancerForm({ initial, id }: { initial?: OwnerFreelancer; id?: string }) {
  const t = useTranslations("Freelancer");
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [headline, setHeadline] = useState(initial?.headline ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState<FreelancerCategory>(initial?.category ?? "other");
  const [specialties, setSpecialties] = useState(join(initial?.specialties));
  const [services, setServices] = useState(join(initial?.services));
  const [languages, setLanguages] = useState(join(initial?.languages));
  const [cityId, setCityId] = useState(initial?.cityId ?? "");
  const [country, setCountry] = useState(initial?.country ?? "");
  const [serviceArea, setServiceArea] = useState(join(initial?.serviceArea));
  const [serviceModes, setServiceModes] = useState<FreelancerServiceMode[]>(initial?.serviceModes ?? []);
  const [profile, setProfile] = useState(initial?.images.profile ?? "");
  const [cover, setCover] = useState(initial?.images.cover ?? "");
  const [gallery, setGallery] = useState<string[]>(initial?.images.gallery ?? []);
  const [website, setWebsite] = useState(initial?.contact.website ?? "");
  const [instagram, setInstagram] = useState(initial?.contact.instagram ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.contact.whatsapp ?? "");
  const [email, setEmail] = useState(initial?.contact.email ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<OwnerFreelancer | null>(null);
  const busyRef = useRef(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyRef.current) return;
    const request = {
      displayName, headline, description, category, specialties: split(specialties), services: split(services),
      languages: split(languages), cityId, country, serviceArea: split(serviceArea), serviceModes,
      images: { profile, ...(id ? { cover: cover || null } : cover ? { cover } : {}), gallery },
      contact: id
        ? { website: website.trim() || null, instagram: instagram.trim() || null, whatsapp: whatsapp.trim() || null, email: email.trim() || null }
        : Object.fromEntries(Object.entries({ website, instagram, whatsapp, email }).filter(([, value]) => value.trim()).map(([key, value]) => [key, value.trim()])),
    };
    const parsed = id ? UpdateFreelancerRequestSchema.safeParse(request) : CreateFreelancerRequestSchema.safeParse(request);
    if (!parsed.success) { setError(t("errors.invalid")); return; }
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = id ? await freelancerService.update(id, parsed.data as UpdateFreelancerRequest) : await freelancerService.create(parsed.data as CreateFreelancerRequest);
      if (!id) setCreated(result);
    } catch (submitError) {
      if (axios.isAxiosError(submitError) && submitError.response?.status === 401) setError(t("errors.unauthorized"));
      else if (axios.isAxiosError(submitError) && submitError.response?.status === 409) setError(t("errors.quota"));
      else setError(getApiError(submitError).message || t("errors.generic"));
    } finally { busyRef.current = false; setBusy(false); }
  };

  if (created) return <section role="status" className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-6"><h2 className="text-xl font-semibold">{t("success.title")}</h2><p>{t("success.pending")}</p><p className="break-all text-sm">{t("success.id", { id: created.id })}</p><Link className="font-semibold text-orange-800 underline" href="/user/myFreelancers">{t("success.manage")}</Link></section>;

  const textField = (key: "displayName" | "headline" | "description" | "country", value: string, setter: (value: string) => void) => (
    <label className="block space-y-2"><span className="text-sm font-medium text-gray-700">{t(`fields.${key}`)}</span>{key === "description" ? <textarea required value={value} onChange={(event) => setter(event.target.value)} disabled={busy} rows={5} className="w-full rounded-xl border px-4 py-3" /> : <input required value={value} onChange={(event) => setter(event.target.value)} disabled={busy} className="w-full rounded-xl border px-4 py-3" />}</label>
  );

  return <form onSubmit={submit} className="space-y-7" noValidate aria-busy={busy}>
    <div className="grid gap-5 sm:grid-cols-2">{textField("displayName", displayName, setDisplayName)}{textField("headline", headline, setHeadline)}{textField("description", description, setDescription)}
      <label className="block space-y-2"><span className="text-sm font-medium">{t("fields.category")}</span><select value={category} onChange={(event) => setCategory(event.target.value as FreelancerCategory)} className="w-full rounded-xl border px-4 py-3">{categories.map((item) => <option key={item} value={item}>{t(`categories.${item}`)}</option>)}</select></label>
      <div><CitySelector value={cityId} onChange={setCityId} disabled={busy} /></div>{textField("country", country, setCountry)}
      {([["specialties", specialties, setSpecialties], ["services", services, setServices], ["languages", languages, setLanguages], ["serviceArea", serviceArea, setServiceArea]] as const).map(([key, value, setter]) => <label key={key} className="block space-y-2"><span className="text-sm font-medium">{t(`fields.${key}`)}</span><textarea value={value} onChange={(event) => setter(event.target.value)} disabled={busy} className="w-full rounded-xl border px-4 py-3" /></label>)}
    </div>
    <fieldset className="space-y-3"><legend className="mb-2 text-sm font-medium">{t("fields.serviceModes")}</legend><div className="flex flex-wrap gap-4">{modes.map((mode) => <label key={mode} className="flex items-center gap-2"><input type="checkbox" checked={serviceModes.includes(mode)} onChange={(event) => setServiceModes((current) => event.target.checked ? [...current, mode] : current.filter((item) => item !== mode))} /><span>{t(`modes.${mode}`)}</span></label>)}</div></fieldset>
    <section className="space-y-4"><h2 className="font-semibold">{t("fields.images")}</h2><div><p className="mb-2 text-sm">{t("fields.profileImage")}</p><ImageUpload value={profile || undefined} onChange={setProfile} onRemove={() => setProfile("")} disabled={busy} /></div><div><p className="mb-2 text-sm">{t("fields.coverImage")}</p><ImageUpload value={cover || undefined} onChange={setCover} onRemove={() => setCover("")} disabled={busy} /></div><div><p className="mb-2 text-sm">{t("fields.gallery")}</p><MultipleImageUpload value={gallery} onChange={setGallery} disabled={busy} maxImages={20} /></div></section>
    <section className="grid gap-4 sm:grid-cols-2"><h2 className="sm:col-span-2 font-semibold">{t("fields.contact")}</h2>{([["website", website, setWebsite, "url"], ["instagram", instagram, setInstagram, "text"], ["whatsapp", whatsapp, setWhatsapp, "tel"], ["email", email, setEmail, "email"]] as const).map(([key, value, setter, type]) => <label key={key} className="space-y-2 text-sm"><span>{t(`fields.${key}`)}</span><input type={type} value={value} onChange={(event) => setter(event.target.value)} disabled={busy} className="w-full rounded-xl border px-4 py-3" /></label>)}</section>
    {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p> : null}
    <button disabled={busy} className="min-h-12 w-full rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? t("actions.saving") : id ? t("actions.update") : t("actions.create")}</button>
  </form>;
}
