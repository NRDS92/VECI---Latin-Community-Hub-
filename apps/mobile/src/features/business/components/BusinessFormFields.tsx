import { useState } from "react";
import { Pressable, Switch, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BusinessPricingTypeSchema } from "@ndrs92/contracts";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";
import { FormField, FormSection } from "../../events/create/EventFormFields";
import { discoveryCategoryLabel } from "../../discover/discover.copy";
import { communityLocale } from "../../discover/communities/communityDiscover.copy";
import { businessCategories, businessSubcategories } from "../business-form.helpers";
import { useBusinessFormCopy } from "../business-form.copy";
import type { BusinessErrors, BusinessFormPatch, BusinessFormValues, ContactField } from "../business-form.types";

export { FormSection };

export function BusinessFieldError({ message }: { message?: string }) {
  const { component } = useTheme();
  return message ? <Text variant="metadata" accessibilityRole="alert" style={{ color: component.badge.text.error }}>{message}</Text> : null;
}

export function ChoiceGroup<T extends string>({ choices, value, select, label }: {
  choices: readonly T[]; value: T; select: (value: T) => void; label: (value: T) => string;
}) {
  const { color, radius, space } = useTheme();
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[8] }}>
    {choices.map(choice => <Pressable key={choice} onPress={() => select(choice)} accessibilityRole="button"
      accessibilityState={{ selected: choice === value }} style={{
        minHeight: 44, paddingHorizontal: space[12], justifyContent: "center", borderWidth: 1,
        borderRadius: radius.md, borderColor: color.interactiveBorder, backgroundColor: choice === value ? color.action : color.surface,
      }}><Text variant="metadata" style={{ color: choice === value ? color.onAction : color.text }}>{label(choice)}</Text></Pressable>)}
  </View>;
}

type FormProps = { draft: BusinessFormValues; patch: BusinessFormPatch; errors: BusinessErrors };

export function BusinessBasicFields({ draft, patch, errors }: FormProps) {
  const copy = useBusinessFormCopy();
  const locale = communityLocale();
  const subcategories = businessSubcategories(draft.category);
  return <FormSection title={copy.information}>
    <FormField required label={copy.name} value={draft.name} onChangeText={name => patch({ name })} />
    <BusinessFieldError message={errors.name && copy.nameError} />
    <FormField multiline label={copy.description} value={draft.description} onChangeText={description => patch({ description })} />
    <Text variant="controlStrong">{copy.category} *</Text>
    <ChoiceGroup choices={businessCategories} value={draft.category} label={category => discoveryCategoryLabel(category, locale)}
      select={category => { if (category !== draft.category) patch({ category, subCategory: undefined }); }} />
    <Text variant="controlStrong">{copy.subCategory}</Text>
    <ChoiceGroup choices={["", ...subcategories]} value={draft.subCategory ?? ""}
      label={item => item ? discoveryCategoryLabel(item, locale) : copy.none}
      select={item => patch({ subCategory: subcategories.find(category => category === item) })} />
    <BusinessFieldError message={errors.subCategory && copy[errors.subCategory]} />
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <Text variant="controlStrong">{copy.latino}</Text>
      <Switch accessibilityLabel={copy.latino} value={draft.isLatinoOwned} onValueChange={isLatinoOwned => patch({ isLatinoOwned })} />
    </View>
    <FormField label={copy.origin} value={draft.countryOfOrigin} onChangeText={countryOfOrigin => patch({ countryOfOrigin })} />
    <BusinessListField label={copy.tags} values={draft.tags} change={tags => patch({ tags })} />
    <BusinessListField label={copy.languages} values={draft.languages} change={languages => patch({ languages })} />
  </FormSection>;
}

function BusinessListField({ label, values, change }: { label: string; values: string[]; change: (values: string[]) => void }) {
  const [input, setInput] = useState("");
  const copy = useBusinessFormCopy();
  const { space } = useTheme();
  function add() {
    const next = input.trim();
    if (next && !values.includes(next)) change([...values, next]);
    setInput("");
  }
  return <View style={{ gap: space[4] }}>
    <FormField label={label} value={input} onChangeText={setInput} onSubmitEditing={add} />
    <Button label={copy.add} accessibilityLabel={copy.add + " " + label} variant="secondary" size="small" disabled={!input.trim()} onPress={add} />
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[4] }}>
      {values.map((value, index) => <Button key={value + index} label={value + " ×"} size="small" variant="ghost"
        accessibilityLabel={copy.remove + " " + value} onPress={() => change(values.filter((_, position) => position !== index))} />)}
    </View>
  </View>;
}

const contacts: { field: ContactField; icon: keyof typeof Ionicons.glyphMap; keyboard: TextInputProps["keyboardType"] }[] = [
  { field: "website", icon: "globe-outline", keyboard: "url" },
  { field: "instagram", icon: "logo-instagram", keyboard: "url" },
  { field: "email", icon: "mail-outline", keyboard: "email-address" },
  { field: "whatsapp", icon: "logo-whatsapp", keyboard: "phone-pad" },
  { field: "phone", icon: "call-outline", keyboard: "phone-pad" },
];

export function BusinessContactFields({ draft, patch, errors }: FormProps) {
  const copy = useBusinessFormCopy();
  const { color, space } = useTheme();
  return <FormSection title={copy.contact}>
    {contacts.map(({ field, icon, keyboard }) => <View key={field} style={{ flexDirection: "row", gap: space[8], alignItems: "flex-start" }}>
      <Ionicons name={icon} size={20} color={color.muted} style={{ marginTop: 32 }} />
      <View style={{ flex: 1 }}>
        <FormField label={copy[field]} keyboardType={keyboard} value={draft.contact[field]}
          autoCapitalize="none" autoCorrect={false} onChangeText={value => patch({ contact: { ...draft.contact, [field]: value } })} />
        <BusinessFieldError message={errors[field] && copy[errors[field]]} />
      </View>
    </View>)}
  </FormSection>;
}

export function BusinessPricingFields({ draft, patch, errors }: FormProps) {
  const copy = useBusinessFormCopy();
  const pricing = draft.pricing;
  const amountFields = pricing.type === "range" ? (["min", "max"] as const) : (["amount"] as const);
  return <FormSection title={copy.prices}>
    <ChoiceGroup choices={BusinessPricingTypeSchema.options} value={pricing.type} label={item => copy[item]}
      select={type => patch({ pricing: { ...pricing, type } })} />
    {amountFields.map(field => <FormField key={field} label={copy[field]} keyboardType="decimal-pad" value={pricing[field]}
      onChangeText={value => patch({ pricing: { ...pricing, [field]: value } })} />)}
    <FormField label={copy.description} value={pricing.description} onChangeText={description => patch({ pricing: { ...pricing, description } })} />
    <BusinessFieldError message={errors.pricing && copy.priceError} />
  </FormSection>;
}
