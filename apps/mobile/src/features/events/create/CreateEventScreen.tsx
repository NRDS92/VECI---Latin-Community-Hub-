import Animated from "react-native-reanimated";
import { useNavigationScroll } from "../../../shared/navigation/NavigationMotion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Image, Keyboard, KeyboardAvoidingView, Platform, StatusBar, useColorScheme, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { CreateEventRequestSchema, type AvailableEventOrganizer } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useFloatingTabBarScrollInset } from "../../../shared/navigation/FloatingTabBar";
import { useAuth } from "../../../shared/context/AuthContext";
import { getAvailableEventOrganizers } from "../api/events.api";
import { useCreateEvent } from "../hooks/useCreateEvent";
import { uploadEventImage } from "../services/uploadEventImage.service";
import { eventFormCopy } from "./copy";
import { blankDraft, eligibleOrganizer, eventRequest, httpsUrl, organizerKey, validateDraft, type EventDraft, type FieldErrors } from "./eventForm";
import { EventAdditionalInformation, EventBasicInformation, EventPricingFields, EventScheduleFields,
  FieldError, LoadingOrganizer, OrganizerRow } from "./EventFormFields";
import EventLocationFields from "./EventLocationFields";
import { uploadEventPDF, type EventPDF } from "./attachments";

const IMAGE_LIMIT = 6;

export default function CreateEventScreen() {
  const { businessId, communityId } = useLocalSearchParams<{ businessId?: string; communityId?: string }>();
  const { token, user, setShowLoginModal } = useAuth();
  const { color, space } = useTheme();
  const onNavigationScroll = useNavigationScroll();
  const bottom = useFloatingTabBarScrollInset();
  const focused = useIsFocused();
  const dark = useColorScheme() === "dark";
  const copy = eventFormCopy();
  const preferred = communityId ? "community:" + communityId : businessId ? "business:" + businessId : undefined;
  return <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: color.canvas }}>
    {focused && <StatusBar barStyle={dark ? "light-content" : "dark-content"} backgroundColor={color.canvas} />}
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Animated.ScrollView onScroll={onNavigationScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: space[16], gap: space[16], paddingBottom: bottom }}>
        <Text variant="headingLg">{copy.title}</Text>
        {token && user ? <OrganizerFlow key={user.id} accountId={user.id} preferred={preferred} />
          : <><Text>{copy.expired}</Text><Button label={copy.signIn} onPress={() => setShowLoginModal(true)} /></>}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function OrganizerFlow({ accountId, preferred }: { accountId: string; preferred?: string }) {
  const { setShowLoginModal } = useAuth();
  const { space } = useTheme();
  const copy = eventFormCopy();
  const [selected, setSelected] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const [lastOrganizer, setLastOrganizer] = useState<AvailableEventOrganizer>();
  const query = useQuery({ queryKey: ["create-event-organizers", accountId], queryFn: getAvailableEventOrganizers, gcTime: 0, retry: false });
  const refetch = query.refetch;
  useFocusEffect(useCallback(() => { void refetch({ cancelRefetch: false }); }, [refetch]));
  const organizer = query.isSuccess && !query.isFetching ? eligibleOrganizer(query.data, preferred ?? selected) : undefined;
  useEffect(() => {
    if (!query.isSuccess || query.isFetching || !preferred) return;
    if (organizer) setSelected(organizerKey(organizer));
    setChoosing(false);
    router.setParams({ businessId: undefined, communityId: undefined });
  }, [organizer, preferred, query.isFetching, query.isSuccess]);
  useEffect(() => {
    if (organizer) setLastOrganizer(organizer);
  }, [organizer]);
  const expired = isAxiosError(query.error) && query.error.response?.status === 401;
  const showForm = Boolean(organizer && !choosing) || created;
  const currentOrganizer = organizer ?? lastOrganizer;

  return <>
    {!created && (query.isFetching || query.isPending ? <LoadingOrganizer />
      : query.isError ? <>
        <Text accessibilityRole="alert">{expired ? copy.expired : copy.failed}</Text>
        <Button label={expired ? copy.signIn : copy.retry}
          onPress={() => expired ? setShowLoginModal(true) : void query.refetch()} />
      </> : !query.data.length ? <OrganizerRequiredState />
      : !organizer || choosing ? <View style={{ gap: space[8] }}>
        <Text variant="headingSm">{copy.choose}</Text>
        {query.data.map(item => <OrganizerRow key={organizerKey(item)} organizer={item}
          onPress={() => { setSelected(organizerKey(item)); setChoosing(false); }} />)}
        {organizer && <Button label={copy.back} variant="ghost" onPress={() => setChoosing(false)} />}
      </View> : null)}
    {currentOrganizer && <View style={{ display: showForm ? "flex" : "none", gap: space[16] }}>
      <Text variant="headingSm">{copy.organizer}</Text>
      <OrganizerRow organizer={currentOrganizer} />
      {query.data && query.data.length > 1 && !created && <Button label={copy.change} variant="secondary" size="small"
        disabled={busy} onPress={() => setChoosing(true)} />}
      <EventCreationForm organizer={organizer} reportBusy={setBusy} markCreated={setCreated}
        recheck={() => void query.refetch()} />
    </View>}
  </>;
}

function OrganizerRequiredState() {
  const copy = eventFormCopy();
  const { space } = useTheme();
  return <View style={{ gap: space[12] }}>
    <Text>{copy.empty}</Text>
    <Button label={copy.newCommunity} onPress={() => router.push("/community/create")} />
    <Button label={copy.newBusiness} variant="secondary" onPress={() => router.push("/business/CreateBusinessScreen")} />
  </View>;
}

function EventCreationForm({ organizer, reportBusy, markCreated, recheck }: {
  organizer?: AvailableEventOrganizer; reportBusy: (busy: boolean) => void; markCreated: (created: boolean) => void; recheck: () => void;
}) {
  const { setShowLoginModal } = useAuth();
  const { radius, space } = useTheme();
  const copy = eventFormCopy();
  const create = useCreateEvent();
  const [draft, setDraft] = useState(blankDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<keyof ReturnType<typeof eventFormCopy>>();
  const [pdf, setPdf] = useState<EventPDF>();
  const [savedId, setSavedId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [reauth, setReauth] = useState(false);
  const submitted = useRef<string>(undefined);
  const lock = useRef(false);
  const uploaded = useRef(new Map<string, string>());

  function patch(values: Partial<EventDraft>) {
    setDraft(current => ({ ...current, ...values }));
    setErrors(current => ({ ...current, ...Object.fromEntries(Object.keys(values).map(key => [key, undefined])) }));
  }

  async function pickImages() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], allowsMultipleSelection: true,
        selectionLimit: IMAGE_LIMIT - draft.images.length, quality: 0.8,
      });
      if (!result.canceled) patch({ images: Array.from(new Set([...draft.images, ...result.assets.map(asset => asset.uri)])).slice(0, IMAGE_LIMIT) });
    } catch { setMessage("imageFailed"); }
  }

  async function pickPdf() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", multiple: false });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file || file.mimeType !== "application/pdf" || file.size === undefined || file.size > 10 * 1024 * 1024) {
        setMessage("pdfInvalid"); return;
      }
      setPdf({ uri: file.uri, name: file.name });
      setMessage(undefined);
    } catch { setMessage("pdfInvalid"); }
  }

  async function submit() {
    if (lock.current || complete) return;
    let id = submitted.current;
    if (!id && !organizer) return;
    setMessage(undefined);
    setReauth(false);
    if (!id) {
      const validation = validateDraft(draft);
      if (Object.keys(validation).length) { setErrors(validation); setMessage("formInvalid"); return; }
      if (draft.paid && draft.ticket.trim() && draft.links.length >= 10) {
        setErrors({ links: "formInvalid" }); setMessage("formInvalid"); return;
      }
    }
    Keyboard.dismiss();
    lock.current = true;
    setBusy(true);
    reportBusy(true);
    let uploading = false;
    try {
      if (!id && organizer) {
        uploading = true;
        for (const uri of draft.images) {
          if (uploaded.current.has(uri)) continue;
          const url = await uploadEventImage(uri);
          if (!httpsUrl(url)) throw new Error("Invalid image upload response");
          uploaded.current.set(uri, url);
        }
        uploading = false;
        const request = eventRequest(draft, organizer, draft.images.map(uri => uploaded.current.get(uri)!), "Tickets");
        const validation = CreateEventRequestSchema.safeParse(request);
        if (!validation.success) {
          const fieldMap: Record<string, keyof EventDraft> = { dateStart: "start", dateEnd: "end", address: "location",
            latitude: "location", longitude: "location", cityId: "location", price: "amount", goodToKnow: "notes" };
          setErrors(Object.fromEntries(validation.error.issues.map(issue => {
            const field = String(issue.path[0]);
            return [fieldMap[field] ?? field, "formInvalid"];
          })));
          setMessage("formInvalid"); return;
        }
        const result = await create.mutateAsync(request);
        if (typeof result?._id !== "string" || !result._id) throw new Error("Missing created event ID");
        id = result._id;
        submitted.current = id;
        setSavedId(id);
        markCreated(true);
      }
      if (id && pdf) await uploadEventPDF(id, pdf);
      setComplete(true);
      Alert.alert(copy.success);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (id) { setMessage("attachmentFailed"); setReauth(status === 401); }
      else if (status === 401) { setMessage("expired"); setReauth(true); }
      else if (status === 403) { setMessage("unauthorized"); recheck(); }
      else setMessage(uploading ? "imageFailed" : "saveFailed");
    } finally {
      lock.current = false; setBusy(false); reportBusy(false);
    }
  }

  if (complete) return <>
    <Text accessibilityLiveRegion="polite">{copy.success}</Text>
    <Button label={copy.myEvents} onPress={() => {
      submitted.current = undefined;
      uploaded.current.clear();
      setDraft(blankDraft);
      setSavedId(undefined);
      setPdf(undefined);
      setErrors({});
      setComplete(false);
      markCreated(false);
      router.replace("/profile/my-events");
    }} />
  </>;
  return <View style={{ gap: space[16] }}>
    {!savedId && <View pointerEvents={busy ? "none" : "auto"} style={{ gap: space[16] }}>
      <EventBasicInformation draft={draft} patch={patch} errors={errors} images={<>
        <Text variant="controlStrong">{copy.images} * · {draft.images.length}/{IMAGE_LIMIT}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[8] }}>
          {draft.images.map((uri, index) => <View key={uri} style={{ gap: space[4] }}>
            <Image source={{ uri }} resizeMode="cover" style={{ width: 84, height: 70, borderRadius: radius.md }} />
            <Button label={copy.remove} accessibilityLabel={copy.remove + " " + copy.images + " " + (index + 1)}
              size="small" variant="ghost" onPress={() => patch({ images: draft.images.filter(item => item !== uri) })} />
          </View>)}
        </View>
        <Button label={copy.addImage} variant="secondary" size="small" onPress={() => void pickImages()} disabled={draft.images.length >= IMAGE_LIMIT} />
        <FieldError code={errors.images} />
      </>} />
      <EventScheduleFields draft={draft} patch={patch} errors={errors} />
      <EventLocationFields location={draft.location} select={location => patch({ location })} error={errors.location} />
      <EventPricingFields draft={draft} patch={patch} errors={errors} />
      <EventAdditionalInformation draft={draft} patch={patch} errors={errors} attachment={<>
        <Button label={copy.pdf} size="small" variant="secondary" onPress={() => void pickPdf()} />
        {pdf && <><Text>{pdf.name}</Text><Button label={copy.remove} size="small" variant="ghost" onPress={() => setPdf(undefined)} /></>}
      </>} />
    </View>}
    {message && <Text accessibilityRole="alert">{copy[message]}</Text>}
    {reauth && <Button label={copy.signIn} variant="secondary" onPress={() => setShowLoginModal(true)} />}
    <Button label={savedId ? copy.retryPdf : copy.submit} loading={busy} onPress={() => void submit()}
      disabled={!savedId && !organizer} />
    {savedId && <Button label={copy.myEvents} variant="ghost" onPress={() => router.replace("/profile/my-events")} />}
  </View>;
}
