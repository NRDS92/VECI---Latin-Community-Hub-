import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { useFloatingTabBarScrollInset } from "../../../shared/navigation/FloatingTabBar";
import { useAuth } from "../../../shared/context/AuthContext";
import { useEvent, useUpdateEvent } from "../hooks/useEvents";
import { useEventTracking } from "../hooks/useEventTracking";
import { uploadEventImage } from "../services/uploadEventImage.service";
import EventHeader from "../components/EventHeader";
import EventDescription from "../components/EventDescription";
import EventGoodToKnow from "../components/EventGoodToKnow";
import EventContact from "../components/EventContact";
import EventInfo from "../components/EventInfo";
import { eventImages } from "./eventDetail.model";

export default function EventEditScreen({ eventId }: { eventId: string }) {
  const { data: event, isLoading } = useEvent(eventId);
  const update = useUpdateEvent();
  const tracking = useEventTracking();
  const { token } = useAuth();
  const { top } = useSafeAreaInsets();
  const bottom = useFloatingTabBarScrollInset();
  const { color, space } = useTheme();
  const [form, setForm] = useState(event);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (event) setForm({
      ...event, title: event.title || "", description: event.description || "", categories: event.categories || [],
      images: eventImages(event.images), contact: {
        website: event.contact?.website || "", instagram: event.contact?.instagram || "", whatsapp: event.contact?.whatsapp || "",
      },
      goodToKnow: event.goodToKnow || [],
    });
  }, [event]);

  const trackView = tracking.trackView;
  useEffect(() => { void trackView(eventId).catch(() => undefined); }, [eventId, trackView]);

  function field(key: string, value: unknown) {
    setForm((previous: Record<string, unknown>) => ({ ...previous, [key]: value }));
  }
  async function changeImage(uri: string) {
    if (!token) return;
    setUploading(true);
    try { field("images", [await uploadEventImage(uri)]); }
    catch (error) { console.log("Event image upload failed", error); }
    finally { setUploading(false); }
  }

  if (isLoading || (event && !form)) return <ActivityIndicator color={color.action} />;
  if (!event) return <Text>Error loading event</Text>;
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView style={{ flex: 1, backgroundColor: color.canvas }} contentContainerStyle={{ paddingBottom: bottom }}>
      <View style={{ paddingTop: top, alignItems: "flex-start" }}>
        <Button label="Back" size="small" variant="ghost" onPress={() => router.back()} />
      </View>
      <EventHeader image={form.images?.[0]} title={form.title} date={form.dateStart} topInset={0} isEditing
        onChangeTitle={(value: string) => field("title", value)} onChangeImage={changeImage} />
      <View style={{ padding: space[16], gap: space[12], backgroundColor: color.surface }}>
        <EventDescription description={form.description} isEditing event={form}
          onChangeDescription={(value: string) => field("description", value)}
          onChangeCategories={(value: string[]) => field("categories", value)} />
        <EventGoodToKnow items={form.goodToKnow} isEditing onChange={value => field("goodToKnow", value)} />
        <EventContact contact={form.contact} isEditing onChange={value => field("contact", value)} />
        <EventInfo event={form} isEditing onChangeAddress={(value: string) => field("address", value)} />
        <Button label="Save changes" loading={update.isPending || uploading}
          onPress={() => update.mutate({ id: eventId, data: form }, { onSuccess: () => router.back() })} />
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
