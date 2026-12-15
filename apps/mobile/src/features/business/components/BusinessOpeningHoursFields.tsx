import { useState } from "react";
import { Modal, Platform, Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Button, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { weekdays } from "../businessHours";
import { defaultInterval, emptyBusinessHours } from "../business-form.helpers";
import { useBusinessFormCopy } from "../business-form.copy";
import type { BusinessHours } from "../business-form.types";
import { BusinessFieldError, ChoiceGroup, FormSection } from "./BusinessFormFields";

function pickerDate(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}
function pickerTime(value: Date) {
  return [value.getHours(), value.getMinutes()].map(part => String(part).padStart(2, "0")).join(":");
}

export default function BusinessOpeningHoursFields({ value, change, error }: {
  value?: BusinessHours; change: (hours: BusinessHours) => void; error?: boolean;
}) {
  const copy = useBusinessFormCopy();
  const locale = communityLocale();
  const { color, radius, space } = useTheme();
  const [day, setDay] = useState<keyof BusinessHours>("monday");
  const [timeEdit, setTimeEdit] = useState<{ index: number; key: "open" | "close"; date: Date }>();
  const schedule = value ?? emptyBusinessHours();
  const active = schedule[day];
  const intervals = active.intervals ?? [];
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const longDay = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const dayDate = (key: keyof BusinessHours) => new Date(Date.UTC(2026, 0, 5 + weekdays.indexOf(key)));
  function update(next: BusinessHours[typeof day]) { change({ ...schedule, [day]: next }); }
  function save(index: number, key: "open" | "close", date: Date) {
    update({ ...active, intervals: intervals.map((interval, position) =>
      index === position ? { ...interval, [key]: pickerTime(date) } : interval) });
  }
  function pick(index: number, key: "open" | "close", time: string) {
    const date = pickerDate(time);
    if (Platform.OS === "android") DateTimePickerAndroid.open({
      value: date, mode: "time", is24Hour: true,
      onChange: (event, selected) => { if (event.type === "set" && selected) save(index, key, selected); },
    });
    else setTimeEdit({ index, key, date });
  }
  return <FormSection title={copy.hours}>
    <ChoiceGroup choices={weekdays} value={day} select={setDay} label={key => shortDay.format(dayDate(key)) + (schedule[key].isOpen ? " ✓" : "")} />
    <View style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text variant="controlStrong">{longDay.format(dayDate(day)) + " · " + (active.isOpen ? copy.open : copy.closed)}</Text>
      <Switch accessibilityLabel={longDay.format(dayDate(day)) + " · " + copy.open} value={active.isOpen}
        onValueChange={isOpen => update({ isOpen, intervals: isOpen ? [defaultInterval] : [] })} />
    </View>
    {active.isOpen && intervals.map((interval, index) => <View key={index}
      style={{ flexDirection: "row", alignItems: "center", gap: space[4] }}>
      <Button label={interval.open} accessibilityLabel={copy.starts + " " + (index + 1)}
        variant="secondary" size="small" onPress={() => pick(index, "open", interval.open)} />
      <Text>–</Text>
      <Button label={interval.close} accessibilityLabel={copy.ends + " " + (index + 1)}
        variant="secondary" size="small" onPress={() => pick(index, "close", interval.close)} />
      <IconButton renderIcon={tint => <Ionicons name="trash-outline" size={20} color={tint} />} accessibilityLabel={copy.remove + " " + (index + 1)}
        onPress={() => update({ ...active, intervals: intervals.filter((_, position) => position !== index) })} />
    </View>)}
    {active.isOpen && <Button label={copy.interval} size="small" variant="secondary"
      onPress={() => update({ ...active, intervals: [...intervals, defaultInterval] })} />}
    <BusinessFieldError message={error ? copy.invalid : undefined} />
    {timeEdit && <Modal transparent onRequestClose={() => setTimeEdit(undefined)}>
      <View style={{ flex: 1, justifyContent: "center", padding: space[16], backgroundColor: color.canvas }}>
        <View style={{ borderRadius: radius.md, backgroundColor: color.surface, padding: space[16] }}>
          <DateTimePicker value={timeEdit.date} mode="time" display="spinner"
            onChange={(_, date) => { if (date) setTimeEdit({ ...timeEdit, date }); }} />
          <Button label={copy.save} onPress={() => { save(timeEdit.index, timeEdit.key, timeEdit.date); setTimeEdit(undefined); }} />
          <Button label={copy.close} variant="ghost" onPress={() => setTimeEdit(undefined)} />
        </View>
      </View>
    </Modal>}
  </FormSection>;
}
