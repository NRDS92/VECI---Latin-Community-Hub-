"use client";

import { Button } from "@/components/ui/primitives/Button";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { OwnerOfferEditor } from "@/features/business/OwnerOffers";
import OwnerOfferNavigation from "@/features/business/OwnerOfferNavigation";
import PreparedBusinessOfferFields from "@/features/business/PreparedBusinessOfferFields";
import { offerLabels } from "@/features/business/owner-offer-labels";
import { eligibleForOffers } from "@/features/business/owner-offers";
import { usePreparedBusinessOffers } from "@/features/business/usePreparedBusinessOffers";
import { useNotification } from "@/components/notifications/NotificationProvider";
import { getApiError } from "@/lib/api/apiError";
import LocationSelector from "@/components/location/LocationSelector";
import { businessService } from "@/features/business/business.service";
import { buildCreateBusinessRequest, buildUpdateBusinessRequest, getEditableBusinessLocation, isCompleteBusinessLocation, isValidBusinessName } from "@/features/business/business-form.helpers";
import { CreateBusinessRequestSchema, UpdateBusinessRequestSchema, type CreateBusinessRequest } from "@ndrs92/contracts";
import { OwnerBusinessResponseSchema, type OwnerBusiness } from "@ndrs92/contracts";
import {
    BusinessCategory,
    BusinessSubCategory,
    BusinessPricingType,
    BusinessOpeningHours,
} from "@/features/business/business.types";
import type { LocationSelectionData } from "@/features/location/location.types";
import DocumentUpload, {
    type DocumentUploadValue,
} from "../../components/upload/DocumentUpload";
import BusinessImagesSection from "./BusinessImagesSection";
import BusinessBasicInformation from "./BusinessBasicInformation";
import BusinessCategorySection from "./BusinessCategorySection";
import BusinessPricingSection from "./BusinessPricingSection";
import BusinessContactSection from "./BusinessContactSection";
import BusinessDetailsSection, {
    BusinessDocument,
} from "./BusinessDetailsSection";
import BusinessOpengHours from "./BusinessOpenHours";
import styles from "./BusinessForm.module.css";
// ======================================================
// CATEGORIES
// ======================================================
const categories: {
    value: BusinessCategory;
    label: string;
}[] = [
    { value: "food", label: "Food" },
    { value: "entertainment", label: "Entertainment" },
    { value: "services", label: "Services" },
    { value: "shopping", label: "Shopping" },
    { value: "education", label: "Education" },
    { value: "health", label: "Health" },
];
// ======================================================
// SUBCATEGORIES
// ======================================================
const subCategories: {
    value: BusinessSubCategory;
    label: string;
    category: BusinessCategory;
}[] = [
    // FOOD
    {
        value: "restaurant",
        label: "Restaurant",
        category: "food",
    },
    {
        value: "cafe",
        label: "Café",
        category: "food",
    },
    {
        value: "bar",
        label: "Bar",
        category: "food",
    },
    {
        value: "bakery",
        label: "Bakery",
        category: "food",
    },
    {
        value: "catering",
        label: "Catering",
        category: "food",
    },
    // ENTERTAINMENT
    {
        value: "club",
        label: "Club",
        category: "entertainment",
    },
    {
        value: "event_venue",
        label: "Event Venue",
        category: "entertainment",
    },
    {
        value: "event_organizer",
        label: "Event Organizer",
        category: "entertainment",
    },
    {
        value: "cultural_center",
        label: "Cultural Center",
        category: "entertainment",
    },
    {
        value: "dance_school",
        label: "Dance School",
        category: "entertainment",
    },

    // SERVICES
    {
        value: "beauty_salon",
        label: "Beauty Salon",
        category: "services",
    },
    {
        value: "barbershop",
        label: "Barbershop",
        category: "services",
    },
    {
        value: "repair",
        label: "Repair",
        category: "services",
    },
    {
        value: "agency",
        label: "Agency",
        category: "services",
    },
    {
        value: "translator",
        label: "Translator",
        category: "services",
    },
    {
        value: "photographer",
        label: "Photographer",
        category: "services",
    },
    {
        value: "freelancer",
        label: "Freelancer",
        category: "services",
    },

    // SHOPPING
    {
        value: "latin_store",
        label: "Latin Store",
        category: "shopping",
    },
    {
        value: "supermarket",
        label: "Supermarket",
        category: "shopping",
    },
    {
        value: "clothing",
        label: "Clothing",
        category: "shopping",
    },
    {
        value: "product_seller",
        label: "Product Seller",
        category: "shopping",
    },

    // EDUCATION
    {
        value: "language_school",
        label: "Language School",
        category: "education",
    },
    {
        value: "academy",
        label: "Academy",
        category: "education",
    },
    {
        value: "private_teacher",
        label: "Private Teacher",
        category: "education",
    },

    // HEALTH
    {
        value: "clinic",
        label: "Clinic",
        category: "health",
    },
    {
        value: "gym",
        label: "Gym",
        category: "health",
    },
];


interface BusinessFormProps {
    initialBusiness?: OwnerBusiness;
}

export default function BusinessForm({ initialBusiness }: BusinessFormProps) {
    
    const router = useRouter();
    const { notify } = useNotification();
    const { user } = useAuth();
    const locale = useLocale();
    const t = useMemo(() => offerLabels(locale), [locale]);
    const prepared = usePreparedBusinessOffers(initialBusiness ? undefined : user?._id, t.unsaved);
    const [savedBusiness, setSavedBusiness] = useState(initialBusiness);
    const [offerEditorsMounted, setOfferEditorsMounted] = useState(() => !!initialBusiness && eligibleForOffers(initialBusiness));
    const [businessSaved, setBusinessSaved] = useState(false);
    const submitting = useRef(false);
    // ==================================================
    // IDENTITY
    // ==================================================
    const [name, setName] = useState(initialBusiness?.name ?? "");
    const [description, setDescription] = useState(initialBusiness?.description ?? "");
    // ==================================================
    // CLASSIFICATION
    // ==================================================
    const [category, setCategory] =
        useState<BusinessCategory>(initialBusiness?.category ?? "food");
    const [subCategory, setSubCategory] =
        useState<BusinessSubCategory | "">(initialBusiness?.subCategory ?? "");
    const eligible = eligibleForOffers({ category, subCategory });
    const savedEligible = !!savedBusiness && eligibleForOffers(savedBusiness);
    // ==================================================
    // IMAGES
    // ==================================================
    const [profileImage, setProfileImage] = useState(initialBusiness?.images.profile ?? "");
    const [coverImage, setCoverImage] = useState(initialBusiness?.images.cover ?? "");
    const [galleryImages, setGalleryImages] =
        useState<string[]>(initialBusiness?.images.gallery ?? []);
    // ==================================================
    // LOCATION
    // ==================================================
    const [location, setLocation] =
        useState<LocationSelectionData | null>(initialBusiness ? getEditableBusinessLocation(initialBusiness) : null);
    const [locationChanged, setLocationChanged] = useState(false);
    // ==================================================
    // CONTACT
    // ==================================================
    const [email, setEmail] = useState(initialBusiness?.contact.email ?? "");
    const [phone, setPhone] = useState(initialBusiness?.contact.phone ?? "");
    const [website, setWebsite] = useState(initialBusiness?.contact.website ?? "");
    const [instagram, setInstagram] = useState(initialBusiness?.contact.instagram ?? "");
    const [whatsapp, setWhatsapp] = useState(initialBusiness?.contact.whatsapp ?? "");
    // ==================================================
    // DOCUMENTS
    // ==================================================
    const [documents, setDocuments] = useState<BusinessDocument[]>(initialBusiness?.documents.map((document) => ({
        type: document.type,
        url: document.url,
        name: document.name ?? "",
    })) ?? []);
    // ==================================================
    // PRICING
    // ==================================================
    const [pricingType, setPricingType] =
        useState<BusinessPricingType>(initialBusiness?.profile.pricing?.type ?? "starting_at");
    const [priceAmount, setPriceAmount] =
        useState(initialBusiness?.profile.pricing?.amount?.toString() ?? "");
    const [priceMinAmount, setPriceMinAmount] =
        useState(initialBusiness?.profile.pricing?.minAmount?.toString() ?? "");
    const [priceMaxAmount, setPriceMaxAmount] =
        useState(initialBusiness?.profile.pricing?.maxAmount?.toString() ?? "");
    const [priceDescription, setPriceDescription] =
        useState(initialBusiness?.profile.pricing?.description ?? "");
    // ==================================================
    // SCHEDULE
    // ==================================================
    const [openingHours, setOpeningHours] =
    useState<BusinessOpeningHours>(initialBusiness?.profile.openingHours ?? {
        monday: {
            isOpen: false,
            intervals: [],
        },
        tuesday: {
            isOpen: false,
            intervals: [],
        },
        wednesday: {
            isOpen: false,
            intervals: [],
        },
        thursday: {
            isOpen: false,
            intervals: [],
        },
        friday: {
            isOpen: false,
            intervals: [],
        },
        saturday: {
            isOpen: false,
            intervals: [],
        },
        sunday: {
            isOpen: false,
            intervals: [],
        },
    });
    // ==================================================
    // COMMUNITY
    // ==================================================
    const [isLatinoOwned, setIsLatinoOwned] =
        useState(initialBusiness?.community.isLatinoOwned ?? true);
    const [countryOfOrigin, setCountryOfOrigin] =
        useState(initialBusiness?.community.countryOfOrigin ?? "");
    // ==================================================
    // TAGS
    // ==================================================
    const [tagsInput, setTagsInput] =
        useState("");
    const [tags, setTags] =
        useState<string[]>(initialBusiness?.tags ?? []);
    // ==================================================
    // LANGUAGES
    // ==================================================
    const [languagesInput, setLanguagesInput] =
        useState("");
    const [languages, setLanguages] =
        useState<string[]>(initialBusiness?.profile.languages ?? []);
    // =================================================
    // UI
    // ==================================================
    const [loading, setLoading] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);
    const formValues = {
        name, description, category, subCategory, languages, openingHours,
        pricing: { type: pricingType, amount: priceAmount, minAmount: priceMinAmount, maxAmount: priceMaxAmount, description: priceDescription },
        profileImage, coverImage, galleryImages, documents,
        email, phone, website, instagram, whatsapp, isLatinoOwned, countryOfOrigin, tags,
    };
    const snapshot = JSON.stringify({ formValues, location, tagsInput, languagesInput });
    const [lastSavedSnapshot, setLastSavedSnapshot] = useState(snapshot);
    const businessDirty = snapshot !== lastSavedSnapshot;
    useEffect(() => {
        if (!businessDirty || prepared.pending || prepared.busy || prepared.offers.businessId) return;
        const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        const guard = (event: MouseEvent) => {
            if (event.target instanceof Element && event.target.closest("a[href]") && !window.confirm(t.unsaved)) {
                event.preventDefault();
                event.stopPropagation();
            }
        };
        window.addEventListener("beforeunload", unload);
        document.addEventListener("click", guard, true);
        return () => {
            window.removeEventListener("beforeunload", unload);
            document.removeEventListener("click", guard, true);
        };
    }, [businessDirty, prepared.pending, prepared.busy, prepared.offers.businessId, t.unsaved]);
    // =================================================
    // FILTER SUBCATEGORIES
    // ==================================================
    const filteredSubCategories =
        subCategories.filter(
            (item) =>
                item.category === category
        );
    // ==================================================
    // TAGS
    // ==================================================
    const addTag = () => {
        const value = tagsInput.trim();
        if (!value || tags.includes(value)) {
            return;
        }
        setTags((current) => [
            ...current,
            value,
        ]);
        setTagsInput("");
    };
    const removeTag = (tag: string) => {
        setTags((current) =>
            current.filter(
                (item) => item !== tag
            )
        );
    };
    // ==================================================
    // LANGUAGES
    // ==================================================
    const addLanguage = () => {
        const value =
            languagesInput.trim();
        if (
            !value ||
            languages.includes(value)
        ) {
            return;
        }
        setLanguages((current) => [
            ...current,
            value,
        ]);
        setLanguagesInput("");
    };
    const removeLanguage = (
        language: string
    ) => {
        setLanguages((current) =>
            current.filter(
                (item) => item !== language
            )
        );
    };
    // ==================================================
    // CATEGORY
    // ==================================================
    const handleCategoryChange = (
        value: BusinessCategory
    ) => {
        setCategory(value);
        setSubCategory("");
    };
    // ==================================================
    // PRICING
    // ==================================================
    // ==================================================
    // SUBMIT
    // ==================================================
    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        if (submitting.current || prepared.offers.businessId || prepared.offers.registrationUnconfirmed) return;
        setBusinessSaved(false);
        setError(null);
        // ------------------------------------------------
        // Basic validation
        // ------------------------------------------------
        if (!isValidBusinessName(name)) {
            setError(
                "Business name must contain at least 2 characters."
            );
            return;
        }
        if (!profileImage) {
            setError(
                "Please upload a profile image."
            );
            return;
        }
        if (!initialBusiness && !isCompleteBusinessLocation(location)) {
            setError(
                "Please select a business location."
            );
            return;
        }
        if (initialBusiness && locationChanged && !isCompleteBusinessLocation(location)) {
            setError("Please select a complete location with address, city, country and coordinates.");
            return;
        }
        let registering = false;
        try {
            submitting.current = true;
            setLoading(true);
            if (initialBusiness) {
                const changedLocation = locationChanged && isCompleteBusinessLocation(location) ? location : undefined;
                const updatePayload = buildUpdateBusinessRequest(formValues, savedBusiness ?? initialBusiness, changedLocation);
                const validation = UpdateBusinessRequestSchema.safeParse(updatePayload);
                if (!validation.success) {
                    setError(validation.error.issues[0]?.message ?? "Please check the business details.");
                    return;
                }
                const response = await businessService.updateBusiness(initialBusiness._id, validation.data);
                const business = OwnerBusinessResponseSchema.parse(response.data).data;
                setSavedBusiness(business);
                setLocationChanged(false);
                setLastSavedSnapshot(snapshot);
                if (eligibleForOffers(business)) setOfferEditorsMounted(true);
                setBusinessSaved(true);
                notify({
                    type: "success",
                    title: "Business updated",
                    message: "Your business has been updated successfully.",
                });
                return;
            }

            if (!isCompleteBusinessLocation(location)) {
                setError("Please select a complete location with address, city, country and coordinates.");
                return;
            }
            const payload: CreateBusinessRequest = buildCreateBusinessRequest({
                ...formValues,
                location,
            });
            const validation = CreateBusinessRequestSchema.safeParse(payload);
            if (!validation.success) {
                setError(validation.error.issues[0]?.message ?? "Please check the business details.");
                return;
            }
            registering = true;
            prepared.markRegistrationUnconfirmed();
            const response = await businessService.createBusiness(validation.data);
            const business = OwnerBusinessResponseSchema.parse(response.data).data;
            if (!/^[a-f\d]{24}$/i.test(business._id)) throw new Error(t.registrationUnconfirmed);
            notify({
                type: "success",
                title: "Business created",
                message: "Your business has been created successfully.",
            });
            if (prepared.hasOffers) {
                await prepared.completeRegistration(business._id);
            } else {
                prepared.reset();
                router.push("/");
            }
        } catch (err) {
            if (registering) {
                const status = isAxiosError(err) ? err.response?.status : undefined;
                if (status && status >= 400 && status < 500 && status !== 408) prepared.clearUnconfirmed();
                else { setError(t.registrationUnconfirmed); return; }
            }
            const apiError = getApiError(err);

            if (apiError.code === "BUSINESS_LIMIT_REACHED") {

                notify({
                    type: "warning",
                    title: "Business limit reached",
                    message:
                        "Your current plan does not allow you to create another business.",
                });

                return;
            }

            setError(apiError.message);
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    };

    const formId = "business-details-form";
    const registeredId = prepared.offers.businessId;
    if (registeredId) return (
        <div className="space-y-5">
            <p role="status" className="font-semibold">{t.registrationDone}</p>
            <PreparedBusinessOfferFields offers={prepared.offers} change={prepared.change} t={t} busy={prepared.busy} />
            <nav className="flex flex-wrap gap-3">
                {prepared.pending && <Button type="button" disabled={prepared.busy} onClick={() => void prepared.retry()}>{t.retryDrafts}</Button>}
                <Link className="underline" href={"/business/edit/" + registeredId}>{t.editBusiness}</Link>
                <Link className="underline" href={"/user/myBusiness/" + registeredId + "/offers/preview"}>{t.preview}</Link>
                <Link className="underline" href="/user/myBusiness">{t.back}</Link>
                {!prepared.pending && <Button type="button" onClick={() => { prepared.reset(); window.location.reload(); }}>{t.startAnother}</Button>}
            </nav>
        </div>
    );

    return (
        <div className="space-y-8">
        {savedBusiness && <div className="space-y-2">
            <Link href="/user/myBusiness" className="underline">{t.back}</Link>
            {savedEligible && <OwnerOfferNavigation business={savedBusiness} t={t} editing />}
        </div>}
        <form
            id={formId}
            onSubmit={handleSubmit}
            className={styles.form + " space-y-10"}
        >
            {/* ==================================================
                IMAGES
            ================================================== */}
                <section className="space-y-4">
                <h2 className="text-lg font-semibold text-veci-text">{t.mediaGallery}</h2>
                <BusinessImagesSection
                    profileImage={profileImage}
                    coverImage={coverImage}
                    galleryImages={galleryImages}
                    onProfileChange={setProfileImage}
                    onCoverChange={setCoverImage}
                    onGalleryChange={setGalleryImages}
                    loading={loading}
                />
                </section>
            {/* ==================================================
                BASIC INFORMATION
            ================================================== */}
            <BusinessBasicInformation
                name={name}
                description={description}
                isLatinoOwned={isLatinoOwned}
                countryOfOrigin={countryOfOrigin}
                tagsInput={tagsInput}
                tags={tags}
                languagesInput={languagesInput}
                languages={languages}
                onNameChange={setName}
                onDescriptionChange={setDescription}
                onLatinoOwnedChange={setIsLatinoOwned}
                onCountryOfOriginChange={setCountryOfOrigin}
                onTagsInputChange={setTagsInput}
                onAddTag={addTag}
                onRemoveTag={removeTag}
                onLanguagesInputChange={setLanguagesInput}
                onAddLanguage={addLanguage}
                onRemoveLanguage={removeLanguage}
                loading={loading}
            />
            {/* ==================================================
                CATEGORY
            ================================================== */}
            <BusinessCategorySection
                category={category}
                subCategory={subCategory}
                categories={categories}
                filteredSubCategories={filteredSubCategories}
                onCategoryChange={handleCategoryChange}
                onSubCategoryChange={setSubCategory}
                loading={loading}
            />
            {/* ==================================================
                OPENING HOURS
            ================================================== */}

            <BusinessOpengHours
                value={openingHours}
                onChange={setOpeningHours}
                loading={loading}
            />
            {/* ==================================================
                PRICING
            ================================================== */}
            <BusinessPricingSection
                pricingType={pricingType}
                priceAmount={priceAmount}
                priceMinAmount={priceMinAmount}
                priceMaxAmount={priceMaxAmount}
                priceDescription={priceDescription}
                onPricingTypeChange={setPricingType}
                onPriceAmountChange={setPriceAmount}
                onPriceMinAmountChange={setPriceMinAmount}
                onPriceMaxAmountChange={setPriceMaxAmount}
                onPriceDescriptionChange={setPriceDescription}
                loading={loading}
            />
            {/* ==================================================
                CONTACT
            ================================================== */}
            <BusinessContactSection
                email={email}
                phone={phone}
                website={website}
                instagram={instagram}
                whatsapp={whatsapp}
                onEmailChange={setEmail}
                onPhoneChange={setPhone}
                onWebsiteChange={setWebsite}
                onInstagramChange={setInstagram}
                onWhatsappChange={setWhatsapp}
                loading={loading}
            />
            {/* ==================================================
                BUSINESS DETAILS
            ================================================== */}
            <BusinessDetailsSection
                documents={documents}
                onDocumentsChange={setDocuments}
                loading={loading}
            />
            {/* ==================================================
                LOCATION
            ================================================== */}
            <section className="space-y-5">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                        {t.location}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        {t.locationHint}
                    </p>
                </div>
                <LocationSelector
                    value={location}
                    onChange={(nextLocation) => {
                        setLocation(nextLocation);
                        setLocationChanged(true);
                    }}
                    disabled={loading}
                />


                {location && (

                    <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">

                        <p>
                            <span className="font-medium">
                                City:
                            </span>{" "}
                            {location.city}
                        </p>


                        <p>
                            <span className="font-medium">
                                Country:
                            </span>{" "}
                            {location.country}
                        </p>


                        {location.state && (

                            <p>
                                <span className="font-medium">
                                    State:
                                </span>{" "}
                                {location.state}
                            </p>

                        )}


                        <p>
                            <span className="font-medium">
                                Address:
                            </span>{" "}
                            {location.formattedAddress}
                        </p>

                    </div>

                )}

            </section>
            
            {/* ==================================================
                ERROR
            ================================================== */}

            {error && (

                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>

            )}


            {/* ==================================================
                SUBMIT
            ================================================== */}

            {businessSaved && <p role="status">{t.businessSaved}</p>}
        </form>

        {!initialBusiness && (eligible || prepared.hasOffers) && <>
            {!eligible && <p role="status">{t.preparedPreserved}</p>}
            <div hidden={!eligible}>
                <PreparedBusinessOfferFields offers={prepared.offers} change={prepared.change} t={t}
                    busy={loading || !!prepared.offers.registrationUnconfirmed} />
            </div>
        </>}

        {initialBusiness && eligible && !savedEligible && <p role="status">{t.saveEligibility}</p>}
        {initialBusiness && offerEditorsMounted && <div hidden={!eligible || !savedEligible} className="space-y-6">
            <section className="space-y-3 rounded-xl border border-veci-divider bg-veci-surface p-4 text-veci-text">
                <h2 className="text-xl font-semibold">{t.publicMenu}</h2>
                <OwnerOfferEditor businessId={initialBusiness._id} kind="menu" t={t} />
            </section>
            <section className="space-y-3 rounded-xl border border-veci-divider bg-veci-surface p-4 text-veci-text">
                <h2 className="text-xl font-semibold">{t.promotions}</h2>
                <OwnerOfferEditor businessId={initialBusiness._id} kind="promotion" t={t} />
            </section>
        </div>}

        {prepared.offers.registrationUnconfirmed && <p role="alert">
            {t.registrationUnconfirmed} <Link href="/user/myBusiness" className="underline">{t.back}</Link>{" "}
            <button type="button" className="underline" disabled={loading} onClick={() => {
                if (window.confirm(t.confirmRegistrationRetry)) { prepared.clearUnconfirmed(); setError(null); }
            }}>{t.retryRegistration}</button>
        </p>}
            <Button
                form={formId}
                type="submit"
                disabled={loading || !!prepared.offers.registrationUnconfirmed}
                size="lg" className="w-full"
            >

                {loading
                    ? initialBusiness ? t.savingBusiness : t.creatingBusiness
                    : initialBusiness ? t.saveBusiness : t.createBusiness}

            </Button>

        </div>
    );
}
