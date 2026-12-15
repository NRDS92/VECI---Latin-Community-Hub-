import { useState, type ReactNode } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, TextInput, View, type TextInputProps } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { Avatar, Button, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { contentTypes } from "../../../shared/ui/contentTypes";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import type { AvailableEventOrganizer } from "@ndrs92/contracts";
import { categories, httpsUrl, type EventDraft, type FieldErrors } from "./eventForm";
import { eventFormCopy } from "./copy";

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const { space } = useTheme();
  return <View style={{ gap: space[8] }}><Text variant="headingSm">{title}</Text>{children}</View>;
}

export function FieldError({ code }: { code?: keyof ReturnType<typeof eventFormCopy> }) {
  const theme = useTheme();
  return code ? <Text variant="metadata" accessibilityRole="alert" style={{ color: theme.component.badge.text.error }}>
    {eventFormCopy()[code]}
  </Text> : null;
}

export function FormField({ label, required, error, ...props }: TextInputProps & {
  label: string; required?: boolean; error?: keyof ReturnType<typeof eventFormCopy>;
}) {
  const { color, radius, space, component } = useTheme();
  return <View style={{ gap: space[4] }}>
    <Text variant="controlStrong">{label}{required ? " *" : ""}</Text>
    <TextInput {...props} accessibilityLabel={label + (required ? " *" : "")}
      placeholderTextColor={color.muted} style={{
        minHeight: props.multiline ? 104 : 48, color: color.text, backgroundColor: color.surface,
        borderWidth: 1, borderColor: error ? component.badge.text.error : color.interactiveBorder,
        borderRadius: radius.md, padding: space[12], textAlignVertical: props.multiline ? "top" : "center",
      }} />
    <FieldError code={error} />
  </View>;
}

export function OrganizerRow({ organizer, onPress }: { organizer: AvailableEventOrganizer; onPress?: () => void }) {
  const { color, radius, space } = useTheme();
  const copy = eventFormCopy();
  const content = contentTypes[organizer.type];
  const body = <View style={{ flexDirection: "row", alignItems: "center", gap: space[12], minHeight: 64,
    padding: space[8], backgroundColor: color.surface, borderRadius: radius.md }}>
    <Avatar source={organizer.image} initials={organizer.name.trim()[0]?.toUpperCase()} />
    <View style={{ flex: 1 }}>
      <Text variant="controlStrong">{organizer.name}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space[4] }}>
        <View style={{ backgroundColor: content.background, padding: space[4], borderRadius: radius.md }}>
          <Ionicons name={content.icon} color={content.text} size={13} />
        </View>
        <Text variant="metadata">{copy[organizer.type]}</Text>
      </View>
    </View>
    {onPress && <Ionicons name="chevron-forward" color={color.muted} size={18} />}
  </View>;
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button"
    accessibilityLabel={organizer.name + ", " + copy[organizer.type]}>{body}</Pressable> : body;
}

const categoryIcons = {
  party: "musical-notes-outline", food: "restaurant-outline", culture: "color-palette-outline",
  sports: "football-outline", meetup: "people-outline", concert: "mic-outline",
} as const;

export function EventBasicInformation({ draft, patch, errors, images }: {
  draft: EventDraft; patch: (values: Partial<EventDraft>) => void; errors: FieldErrors; images: ReactNode;
}) {
  const { space } = useTheme();
  const copy = eventFormCopy();
  return <FormSection title={copy.info}>
    {images}
    <FormField required label={copy.name} maxLength={160} value={draft.title}
      onChangeText={title => patch({ title })} error={errors.title} />
    <Text variant="controlStrong">{copy.category} *</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space[8] }}>
      {categories.map(category => {
        const label = discoveryCategoryLabel(category, communityLocale());
        return <View key={category} style={{ alignItems: "center" }}>
          <IconButton accessibilityLabel={label} checked={draft.category === category}
            variant={draft.category === category ? "primary" : "secondary"} onPress={() => patch({ category })}
            renderIcon={tint => <Ionicons name={categoryIcons[category]} size={20} color={tint} />} />
          <Text variant="metadata">{label}</Text>
        </View>;
      })}
    </View>
    <FieldError code={errors.category} />
    <FormField required multiline label={copy.description} maxLength={10000} value={draft.description}
      onChangeText={description => patch({ description })} error={errors.description} />
  </FormSection>;
}

export function EventScheduleFields({ draft, patch, errors }: {
  draft: EventDraft; patch: (values: Partial<EventDraft>) => void; errors: FieldErrors;
}) {
  const copy = eventFormCopy();
  const { color, space } = useTheme();
  const [iosField, setIosField] = useState<"start" | "end">();
  const [pendingDate, setPendingDate] = useState(new Date());
  const formatter = new Intl.DateTimeFormat(communityLocale(), { dateStyle: "medium", timeStyle: "short" });

  function select(field: "start" | "end") {
    const initial = draft[field] ?? draft.start ?? new Date();
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({ value: initial, mode: "date", onChange: (event, day) => {
        if (event.type !== "set" || !day) return;
        DateTimePickerAndroid.open({ value: day, mode: "time", onChange: (timeEvent, time) => {
          if (timeEvent.type !== "set" || !time) return;
          const date = new Date(day);
          date.setHours(time.getHours(), time.getMinutes(), 0, 0);
          patch({ [field]: date });
        } });
      } });
    } else {
      setPendingDate(initial);
      setIosField(field);
    }
  }

  return <FormSection title={copy.schedule}>
    <Text variant="metadata">{copy.timezone} · {formatter.resolvedOptions().timeZone}</Text>
    {(["start", "end"] as const).map(field => <View key={field} style={{ gap: space[4] }}>
      <Text variant="controlStrong">{copy[field]}{field === "start" ? " *" : ""}</Text>
      <Button size="small" variant="secondary" accessibilityLabel={copy[field] + ", " + (draft[field] ? formatter.format(draft[field]) : copy.chooseDate)}
        label={draft[field] ? formatter.format(draft[field]) : copy.chooseDate} onPress={() => select(field)} />
      {field === "end" && draft.end && <Button size="small" variant="ghost" label={copy.remove} onPress={() => patch({ end: undefined })} />}
      <FieldError code={errors[field]} />
    </View>)}
    {iosField && <Modal transparent animationType="fade" onRequestClose={() => setIosField(undefined)}>
      <View style={{ flex: 1, justifyContent: "center", padding: space[16], backgroundColor: color.canvas }}>
        <DateTimePicker value={pendingDate} mode="datetime" display="spinner"
          onChange={(_, date) => { if (date) setPendingDate(date); }} />
        <Button label={copy.chooseDate} onPress={() => { patch({ [iosField]: pendingDate }); setIosField(undefined); }} />
        <Button label={copy.back} variant="ghost" onPress={() => setIosField(undefined)} />
      </View>
    </Modal>}
  </FormSection>;
}

export function EventPricingFields({ draft, patch, errors }: {
  draft: EventDraft; patch: (values: Partial<EventDraft>) => void; errors: FieldErrors;
}) {
  const copy = eventFormCopy();
  const { space } = useTheme();
  return <FormSection title={copy.price}>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[8] }}>
      <Button label={copy.free} size="small" variant={!draft.paid ? "primary" : "secondary"} onPress={() => patch({ paid: false })} />
      <Button label={copy.paid} size="small" variant={draft.paid ? "primary" : "secondary"} onPress={() => patch({ paid: true })} />
    </View>
    {draft.paid && <>
      <FormField label={copy.amount} required keyboardType="decimal-pad" value={draft.amount}
        onChangeText={amount => patch({ amount })} error={errors.amount} />
      <FormField label={copy.ticket} keyboardType="url" autoCapitalize="none" maxLength={2048} value={draft.ticket}
        onChangeText={ticket => patch({ ticket })} error={errors.ticket} />
    </>}
  </FormSection>;
}

export function EventAdditionalInformation({ draft, patch, errors, attachment }: {
  draft: EventDraft; patch: (values: Partial<EventDraft>) => void; errors: FieldErrors; attachment: ReactNode;
}) {
  const copy = eventFormCopy();
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [badLink, setBadLink] = useState(false);
  const { space, color } = useTheme();
  const visible = expanded || Boolean(errors.contact || errors.links || errors.notes);
  return <View style={{ gap: space[8] }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: visible }} onPress={() => setExpanded(value => !value)}
      style={{ minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text variant="headingSm">{copy.additional}</Text>
      <Ionicons name={visible ? "chevron-up" : "chevron-down"} size={20} color={color.text} />
    </Pressable>
    {visible && <>
      {(["website", "instagram", "whatsapp"] as const).map(key =>
        <FormField key={key} label={copy[key]} autoCapitalize="none" value={draft.contact[key]}
          onChangeText={value => patch({ contact: { ...draft.contact, [key]: value } })} />)}
      <FieldError code={errors.contact} />
      <Text variant="controlStrong">{copy.links}</Text>
      <FormField label={copy.linkName} value={label} onChangeText={setLabel} maxLength={80} />
      <FormField label={copy.linkUrl} value={url} onChangeText={value => { setUrl(value); setBadLink(false); }}
        keyboardType="url" maxLength={2048} autoCapitalize="none" error={badLink ? "urlInvalid" : undefined} />
      <Button label={copy.add} size="small" variant="secondary"
        disabled={!url.trim() || !label.trim() || draft.links.length >= (draft.paid && draft.ticket.trim() ? 9 : 10)}
        onPress={() => {
          const link = httpsUrl(url);
          if (!link) { setBadLink(true); return; }
          patch({ links: [...draft.links, { label: label.trim(), url: link }] });
          setUrl(""); setLabel(""); setBadLink(false);
        }} />
      {draft.links.map((link, index) => <View key={index} style={{ gap: space[4] }}>
        <Text>{link.label} · {link.url}</Text>
        <Button label={copy.remove} variant="ghost" size="small" onPress={() => patch({ links: draft.links.filter((_, i) => i !== index) })} />
      </View>)}
      <FieldError code={errors.links} />
      <FormField label={copy.notes} value={note} onChangeText={setNote} maxLength={500} />
      <Button label={copy.add} size="small" variant="secondary" disabled={!note.trim() || draft.notes.length >= 30}
        onPress={() => { patch({ notes: [...draft.notes, note.trim()] }); setNote(""); }} />
      {draft.notes.map((item, index) => <View key={index} style={{ gap: space[4] }}>
        <Text>{item}</Text>
        <Button label={copy.remove} variant="ghost" size="small" onPress={() => patch({ notes: draft.notes.filter((_, i) => i !== index) })} />
      </View>)}
      <FieldError code={errors.notes} />
      {attachment}
    </>}
  </View>;
}

export function LoadingOrganizer() {
  const { color } = useTheme();
  return <ActivityIndicator color={color.action} accessibilityLabel={eventFormCopy().loading} />;
}
