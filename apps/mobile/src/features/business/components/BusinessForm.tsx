import { useRef, useState } from "react";
import { Alert, Keyboard, View } from "react-native";
import { router } from "expo-router";
import { isAxiosError } from "axios";
import type { OwnerBusiness } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { uploadBusinessFile } from "../../../shared/services/uploadService";
import { useAuth } from "../../../shared/context/AuthContext";
import { useCreateBusiness, useUpdateBusiness } from "../hooks/useCreateBusiness";
import { businessDraft, buildCreateBusinessRequest, buildUpdateBusinessRequest, validateBusiness } from "../business-form.helpers";
import { useBusinessFormCopy } from "../business-form.copy";
import type { BusinessErrors, BusinessFormPatch, ResolveAsset } from "../business-form.types";
import { BusinessBasicFields, BusinessContactFields, BusinessFieldError, BusinessPricingFields } from "./BusinessFormFields";
import BusinessOpeningHoursFields from "./BusinessOpeningHoursFields";
import BusinessLocationFields from "./BusinessLocationFields";
import { BusinessDocumentFields, BusinessImageFields } from "./BusinessMediaFields";

export default function BusinessForm({ business }: { business?: OwnerBusiness }) {
  const copy = useBusinessFormCopy();
  const { space } = useTheme();
  const { setShowLoginModal } = useAuth();
  const create = useCreateBusiness();
  const update = useUpdateBusiness();
  const [draft, setDraft] = useState(() => businessDraft(business));
  const [errors, setErrors] = useState<BusinessErrors>({});
  const [locationChanged, setLocationChanged] = useState(false);
  const [message, setMessage] = useState<string>();
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const lock = useRef(false);
  const uploaded = useRef(new Map<string, string>());

  const patch: BusinessFormPatch = values => {
    setDraft(current => ({ ...current, ...values }));
    setErrors(current => ({ ...current, ...Object.fromEntries(Object.keys(values).map(field => [field, undefined])),
      ...(values.category ? { subCategory: undefined } : {}), ...(values.contact
        ? Object.fromEntries(Object.keys(values.contact).filter(key => values.contact?.[key as keyof typeof values.contact] !==
          draft.contact[key as keyof typeof draft.contact]).map(key => [key, undefined])) : {}) }));
  };

  async function submit() {
    if (lock.current) return;
    const validation = validateBusiness(draft, business, locationChanged);
    setErrors(validation);
    setNeedsSignIn(false);
    if (Object.keys(validation).length) { setMessage(copy.invalidForm); return; }
    Keyboard.dismiss();
    setMessage(undefined);
    lock.current = true;
    setBusy(true);
    const files = [draft.profileImage, draft.coverImage, ...draft.gallery, ...draft.documents.map(item => item.asset)];
    const remaining = new Set(files.flatMap(asset => asset && typeof asset !== "string" && !uploaded.current.has(asset.uri) ? [asset.uri] : []));
    const total = remaining.size;
    let done = 0;
    let uploading = false;
    const resolve: ResolveAsset = async asset => {
      if (typeof asset === "string") return asset;
      const previous = uploaded.current.get(asset.uri);
      if (previous) return previous;
      uploading = true;
      setProgress({ done, total });
      const url = await uploadBusinessFile(asset);
      uploaded.current.set(asset.uri, url);
      done++;
      uploading = false;
      setProgress({ done, total });
      return url;
    };
    try {
      if (business) {
        const data = await buildUpdateBusinessRequest(draft, business, resolve, locationChanged);
        setProgress(undefined);
        await update.mutateAsync({ id: business._id, data });
      } else {
        const data = await buildCreateBusinessRequest(draft, resolve);
        setProgress(undefined);
        await create.mutateAsync(data);
      }
      Alert.alert(business ? copy.saved : copy.created);
      if (router.canGoBack()) router.back();
      else router.replace("/business/MyBusinessesScreen");
    } catch (error) {
      const http = isAxiosError<{ code?: string }>(error) ? error.response : undefined;
      const status = http?.status;
      setNeedsSignIn(status === 401);
      if (status === 401) setMessage(copy.expired);
      else if (status === 403 && business) setMessage(copy.denied);
      else if (http?.data?.code === "BUSINESS_LIMIT_REACHED") setMessage(copy.limit);
      else if (uploading) setMessage(copy.assetFailed);
      else if (status === 400 || status === 422 || (error instanceof Error && error.name === "ZodError")) setMessage(copy.rejected);
      else setMessage(copy.failed);
    } finally {
      lock.current = false;
      setBusy(false);
      setProgress(undefined);
    }
  }

  return <>
    <View pointerEvents={busy ? "none" : "auto"} importantForAccessibility={busy ? "no-hide-descendants" : "auto"}
      style={{ gap: space[16] }}>
      <BusinessImageFields draft={draft} patch={patch} profileError={Boolean(errors.profileImage)} />
      <BusinessBasicFields draft={draft} patch={patch} errors={errors} />
      <BusinessLocationFields value={draft.location} error={Boolean(errors.location)} required={!business || locationChanged}
        select={location => { setLocationChanged(true); patch({ location }); }} />
      <BusinessContactFields draft={draft} patch={patch} errors={errors} />
      <BusinessOpeningHoursFields value={draft.openingHours} error={Boolean(errors.openingHours)}
        change={openingHours => patch({ openingHours })} />
      <BusinessPricingFields draft={draft} patch={patch} errors={errors} />
      <BusinessImageFields draft={draft} patch={patch} galleryOnly galleryError={Boolean(errors.gallery)} />
      <BusinessDocumentFields documents={draft.documents} change={documents => patch({ documents })} />
    </View>
    <BusinessFormActions {...{ business, busy, progress, message, needsSignIn }} signIn={() => setShowLoginModal(true)} submit={() => void submit()} />
  </>;
}

function BusinessFormActions({ business, busy, progress, message, needsSignIn, signIn, submit }: {
  business?: OwnerBusiness; busy: boolean; progress?: { done: number; total: number }; message?: string;
  needsSignIn: boolean; signIn: () => void; submit: () => void;
}) {
  const copy = useBusinessFormCopy();
  return <>
    {!business && <Text variant="metadata">{copy.approval}</Text>}
    {busy && <Text accessibilityLiveRegion="polite">
      {progress ? copy.upload + " · " + progress.done + "/" + progress.total : copy.saving}
    </Text>}
    <BusinessFieldError message={message} />
    {needsSignIn && <Button label={copy.signIn} variant="secondary" onPress={signIn} />}
    <Button label={business ? copy.save : copy.create} loading={busy} disabled={busy} onPress={submit} />
  </>;
}
