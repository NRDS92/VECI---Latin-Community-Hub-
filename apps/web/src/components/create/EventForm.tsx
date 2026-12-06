"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
    CreateEventRequestSchema, UpdateEventRequestSchema,
    type AvailableEventOrganizer, type CreateEventRequest, type UpdateEventRequest,
} from "@ndrs92/contracts";
import { Button } from "@/components/ui/primitives/Button";
import ImageUpload from "@/components/upload/ImageUpload";
import LocationSelector from "@/components/location/LocationSelector";
import { Link } from "@/i18n/navigation";
import { eventsService } from "@/features/events/events.service";
import type { ManagedEvent } from "@/features/events/events.types";
import type { LocationData, LocationSelectionData } from "@/features/location/location.types";

const categories = CreateEventRequestSchema.shape.category.options;
const input = "w-full rounded-xl border border-veci-border bg-veci-surface px-3 py-2.5 text-veci-text focus-visible:outline-2 focus-visible:outline-veci-focus";
const group = "space-y-4 rounded-2xl border border-veci-divider bg-veci-surface p-4 sm:p-6";
const imageCount = 6;
const equal = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function localTime(value?: string) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function EventForm({ initial, communityId }: { initial?: ManagedEvent; communityId?: string } = {}) {
    const t = useTranslations("EventManagement");
    const [organizers, setOrganizers] = useState<AvailableEventOrganizer[]>([]);
    const [organizerState, setOrganizerState] = useState<"loading" | "ready" | "error">("loading");
    const [attempt, setAttempt] = useState(0);
    const [selection, setSelection] = useState(() => communityId ? "community:" + communityId : "");
    const [title, setTitle] = useState(initial?.title ?? "");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [category, setCategory] = useState(initial?.category ?? "culture");
    const [images, setImages] = useState(() => Array.from({ length: imageCount }, (_, index) => initial?.images?.[index] ?? ""));
    const [location, setLocation] = useState<LocationData | null>();
    const originalLocation: LocationSelectionData | undefined = initial ? {
        city: initial.cityId, country: "", formattedAddress: initial.address,
        longitude: initial.location?.coordinates?.[0], latitude: initial.location?.coordinates?.[1],
    } : undefined;
    const [dateStart, setDateStart] = useState(() => localTime(initial?.dateStart));
    const [dateEnd, setDateEnd] = useState(() => localTime(initial?.dateEnd));
    const [priceType, setPriceType] = useState(initial?.price?.type ?? "free");
    const [amount, setAmount] = useState(initial?.price?.amount?.toString() ?? "");
    const [contact, setContact] = useState({ website: "", instagram: "", whatsapp: "", ...initial?.contact });
    const [links, setLinks] = useState(initial?.links ?? []);
    const [linkLabel, setLinkLabel] = useState("");
    const [linkUrl, setLinkUrl] = useState("");
    const [notes, setNotes] = useState(initial?.goodToKnow ?? []);
    const [note, setNote] = useState("");
    const [attachment, setAttachment] = useState<File | null>(null);
    const [savedId, setSavedId] = useState<string>();
    const [complete, setComplete] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string>();
    const pending = useRef(false);
    const editing = Boolean(initial);

    useEffect(() => {
        if (editing) return;
        const controller = new AbortController();
        eventsService.getOrganizers(controller.signal).then(result => {
            if (controller.signal.aborted) return;
            setOrganizers(result);
            setOrganizerState("ready");
        }).catch(() => {
            if (!controller.signal.aborted) setOrganizerState("error");
        });
        return () => controller.abort();
    }, [attempt, editing]);

    const organizer = organizers.find(item => item.type + ":" + item.id === selection);
    const fieldsDisabled = saving || Boolean(savedId) || (!editing && !organizer);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        setError(undefined);
        if (!savedId) {
            if (!initial && !organizer) return setError(t("chooseOrganizer"));
            if (!initial && !images[0]) return setError(t("mainImageRequired"));
            if (!initial && !description.trim()) return setError(t("descriptionRequired"));
            if ((!initial || location !== undefined) && !location) return setError(t("locationRequired"));
            if (!dateStart) return setError(t("dateRequired"));
            if ((!initial || dateStart !== localTime(initial.dateStart)) && new Date(dateStart).getTime() <= Date.now()) {
                return setError(t("futureDate"));
            }
            const datesChanged = !initial || dateStart !== localTime(initial.dateStart) || dateEnd !== localTime(initial.dateEnd);
            if (datesChanged && dateEnd && new Date(dateEnd) <= new Date(dateStart)) return setError(t("endAfterStart"));
            if (!dateEnd && initial?.dateEnd) return setError(t("endRequired"));
            if (priceType === "paid" && (!amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) < 0)) return setError(t("invalidPrice"));
        }

        pending.current = true;
        setSaving(true);
        let id = savedId;
        try {
            if (!id) {
                const imageList = images.filter(Boolean);
                const price = priceType === "paid"
                    ? { type: "paid" as const, amount: Number(amount), currency: "EUR" as const }
                    : { type: "free" as const, currency: "EUR" as const };
                const contactFields = Object.fromEntries(Object.entries(contact).map(([key, value]) => [key, value.trim()]));
                if (initial) {
                    const patch: UpdateEventRequest = {
                        ...(title.trim() !== initial.title ? { title: title.trim() } : {}),
                        ...(description.trim() !== (initial.description ?? "") ? { description: description.trim() } : {}),
                        ...(category !== initial.category ? { category } : {}),
                        ...(!equal(imageList, initial.images ?? []) ? { images: imageList } : {}),
                        ...(location ? { cityId: location.city, address: location.formattedAddress, latitude: location.latitude, longitude: location.longitude } : {}),
                        ...(dateStart !== localTime(initial.dateStart) ? { dateStart: new Date(dateStart).toISOString() } : {}),
                        ...(dateEnd && dateEnd !== localTime(initial.dateEnd) ? { dateEnd: new Date(dateEnd).toISOString() } : {}),
                        ...(priceType !== (initial.price?.type ?? "free") || (priceType === "paid" && Number(amount) !== initial.price?.amount) ? { price } : {}),
                        ...(!equal(links, initial.links ?? []) ? { links } : {}),
                        ...(!equal(notes, initial.goodToKnow ?? []) ? { goodToKnow: notes } : {}),
                    };
                    const changes = Object.fromEntries(Object.entries(contactFields).filter(([key, value]) =>
                        value !== (initial.contact?.[key as keyof typeof initial.contact] ?? "")));
                    if (Object.keys(changes).length) patch.contact = changes;
                    if (Object.keys(patch).length) {
                        if (!UpdateEventRequestSchema.safeParse(patch).success) return setError(t("invalidForm"));
                        await eventsService.updateEvent(initial._id, patch);
                    } else if (!attachment) return setError(t("noChanges"));
                    id = initial._id;
                } else if (organizer && location) {
                    const payload: CreateEventRequest = {
                        title: title.trim(), description: description.trim(), category, images: imageList,
                        eventType: organizer.type === "business" ? "official" : "community",
                        organizer: { type: organizer.type, id: organizer.id },
                        cityId: location.city, address: location.formattedAddress,
                        latitude: location.latitude, longitude: location.longitude,
                        dateStart: new Date(dateStart).toISOString(),
                        ...(dateEnd ? { dateEnd: new Date(dateEnd).toISOString() } : {}),
                        price, contact: contactFields, links, goodToKnow: notes,
                    };
                    if (!CreateEventRequestSchema.safeParse(payload).success) return setError(t("invalidForm"));
                    const { data } = await eventsService.createEvent(payload);
                    id = data.data._id;
                }
                if (!id) return;
                setSavedId(id);
            }
            if (attachment) await eventsService.uploadEventAttachment(id, attachment);
            setComplete(true);
        } catch {
            setError(t(id ? "attachmentFailed" : "saveFailed"));
        } finally {
            pending.current = false;
            setSaving(false);
        }
    }

    if (complete) return (
        <section className={group} role="status">
            <p>{t(editing ? "saved" : "submitted")}</p>
            <Link href="/user/myEvents" className="font-semibold text-veci-action underline">{t("myEvents")}</Link>
        </section>
    );

    return (
        <form className="space-y-5" onSubmit={submit} aria-busy={saving}>
            <fieldset className={group} disabled={saving || Boolean(savedId)}>
                <legend className="px-1 text-lg font-semibold">{t("organizer")}</legend>
                {initial ? <p>{initial.organizer?.name ?? t(initial.organizer?.type ?? "legacyOrganizer")}</p> : (
                    <>
                        {organizerState === "loading" && <p role="status">{t("loadingOrganizers")}</p>}
                        {organizerState === "error" && <div className="space-y-2"><p role="alert">{t("organizerError")}</p><Button variant="secondary" onClick={() => { setOrganizerState("loading"); setAttempt(value => value + 1); }}>{t("retry")}</Button></div>}
                        {organizerState === "ready" && organizers.length === 0 && (
                            <div className="space-y-2"><p>{t("noOrganizers")}</p>
                                <div className="flex flex-wrap gap-4 text-veci-action underline">
                                    <Link href="/create/business">{t("createBusiness")}</Link>
                                    <Link href="/create/community">{t("createCommunity")}</Link>
                                </div>
                            </div>
                        )}
                        <div className="grid gap-3 sm:grid-cols-2">
                            {organizers.map(item => {
                                const key = item.type + ":" + item.id;
                                return <label key={key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-veci-border p-3 has-checked:border-veci-action">
                                    <input type="radio" name="organizer" checked={selection === key} onChange={() => setSelection(key)} />
                                    {item.image && <img src={item.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />}
                                    <span className="min-w-0 break-words"><span className="block font-semibold">{item.name}</span><span className="text-sm text-veci-muted">{t(item.type)}</span></span>
                                </label>;
                            })}
                        </div>
                    </>
                )}
            </fieldset>

            {(initial || organizer) && <fieldset className="space-y-5" disabled={fieldsDisabled}>
                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("details")}</h2>
                    <label className="block space-y-1"><span>{t("title")}</span><input required minLength={3} maxLength={160} className={input} value={title} onChange={event => setTitle(event.target.value)} /></label>
                    <label className="block space-y-1"><span>{t("description")}</span><textarea rows={5} maxLength={10000} className={input} value={description} onChange={event => setDescription(event.target.value)} /></label>
                    <label className="block space-y-1"><span>{t("category")}</span><select className={input} value={category} onChange={event => setCategory(event.target.value as typeof category)}>
                        {categories.map(value => <option value={value} key={value}>{t("categories." + value)}</option>)}
                    </select></label>
                </section>

                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("location")}</h2>
                    <LocationSelector value={location === undefined ? originalLocation ?? null : location} onChange={setLocation}
                        labels={{ search: t("locationSearch"), empty: t("locationEmpty"), failed: t("locationFailed"), selected: t("locationSelected"), change: t("locationChange"), mapEmpty: t("locationMapEmpty") }} disabled={fieldsDisabled} />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block space-y-1"><span>{t("starts")}</span><input required type="datetime-local" className={input} value={dateStart} onChange={event => setDateStart(event.target.value)} /></label>
                        <label className="block space-y-1"><span>{t("ends")}</span><input type="datetime-local" className={input} value={dateEnd} onChange={event => setDateEnd(event.target.value)} /></label>
                    </div>
                </section>

                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("images")}</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {images.map((image, index) => <fieldset key={index} className="min-w-0">
                            <legend className="mb-1 text-sm font-medium">{index ? t("extraImage", { index }) : t("mainImage")}</legend>
                            <ImageUpload value={image || undefined} disabled={fieldsDisabled}
                                labels={{ upload: t("imageUpload"), uploading: t("imageUploading"), preview: t("imagePreview"), hint: t("imageHint"), formatError: t("imageFormatError"), sizeError: t("imageSizeError"), uploadError: t("imageUploadError"), remove: t("remove") }}
                                onChange={url => setImages(values => values.map((value, slot) => slot === index ? url : value))}
                                onRemove={() => setImages(values => values.map((value, slot) => slot === index ? "" : value))} />
                        </fieldset>)}
                    </div>
                </section>

                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("price")}</h2>
                    <label className="block space-y-1"><span>{t("admission")}</span><select className={input} value={priceType} onChange={event => setPriceType(event.target.value === "paid" ? "paid" : "free")}><option value="free">{t("free")}</option><option value="paid">{t("paid")}</option></select></label>
                    {priceType === "paid" && <label className="block space-y-1"><span>{t("amount")}</span><input className={input} required type="number" step="0.01" min={0} value={amount} onChange={event => setAmount(event.target.value)} /></label>}
                </section>

                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("contact")}</h2>
                    {(["website", "instagram", "whatsapp"] as const).map(field => <label key={field} className="block space-y-1"><span>{t(field)}</span><input className={input} value={contact[field]} onChange={event => setContact(values => ({ ...values, [field]: event.target.value }))} /></label>)}
                    <h3 className="font-semibold">{t("links")}</h3>
                    <div className="grid items-end gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                        <label className="block space-y-1"><span>{t("linkLabel")}</span><input maxLength={80} className={input} value={linkLabel} onChange={event => setLinkLabel(event.target.value)} /></label>
                        <label className="block space-y-1"><span>{t("linkUrl")}</span><input maxLength={2048} className={input} value={linkUrl} onChange={event => setLinkUrl(event.target.value)} /></label>
                        <Button variant="secondary" disabled={!linkLabel.trim() || !linkUrl.trim() || links.length >= 10} onClick={() => {
                            if (!URL.canParse(linkUrl.trim()) || !linkUrl.trim().startsWith("https://")) return setError(t("httpsRequired"));
                            setLinks(values => [...values, { label: linkLabel.trim(), url: linkUrl.trim() }]);
                            setLinkLabel(""); setLinkUrl(""); setError(undefined);
                        }}>{t("add")}</Button>
                    </div>
                    {links.map((link, index) => <div key={index} className="flex items-center justify-between gap-3"><span className="min-w-0 break-words">{link.label} · {link.url}</span><Button variant="ghost" onClick={() => setLinks(values => values.filter((_, slot) => slot !== index))}>{t("remove")}</Button></div>)}
                </section>

                <section className={group}>
                    <h2 className="text-lg font-semibold">{t("notes")}</h2>
                    <div className="flex flex-wrap items-end gap-2">
                        <label className="min-w-0 flex-1 space-y-1"><span>{t("note")}</span><input maxLength={500} className={input} value={note} onChange={event => setNote(event.target.value)} /></label>
                        <Button variant="secondary" disabled={!note.trim() || notes.length >= 30} onClick={() => { setNotes(values => [...values, note.trim()]); setNote(""); }}>{t("add")}</Button>
                    </div>
                    {notes.map((value, index) => <div key={index} className="flex items-center justify-between gap-3"><span className="min-w-0 break-words">{value}</span><Button variant="ghost" onClick={() => setNotes(values => values.filter((_, slot) => slot !== index))}>{t("remove")}</Button></div>)}
                </section>

                {(!editing || initial?.attachment) && <section className={group}>
                    <h2 className="text-lg font-semibold">{t("attachment")}</h2>
                    {initial?.attachment && <p className="text-sm text-veci-muted">{initial.attachment.name}</p>}
                    {!editing && <label className="block space-y-1"><span>{t("attachmentHelp")}</span><input type="file" accept="application/pdf" className={input} onChange={event => {
                        const file = event.target.files?.[0];
                        if (file && (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024)) {
                            event.target.value = "";
                            setAttachment(null);
                            return setError(t("attachmentInvalid"));
                        }
                        setError(undefined);
                        setAttachment(file ?? null);
                    }} /></label>}
                </section>}
            </fieldset>}

            {error && <p className="rounded-xl border border-veci-error/40 p-3 text-veci-error" role="alert">{error}</p>}
            {savedId && !complete && <Link href="/user/myEvents" className="mr-3 text-veci-action underline">{t("myEvents")}</Link>}
            <Button type="submit" className="w-full" disabled={saving || (!initial && !organizer)}>
                {t(saving ? "saving" : savedId ? "retryAttachment" : editing ? "save" : "create")}
            </Button>
        </form>
    );
}
