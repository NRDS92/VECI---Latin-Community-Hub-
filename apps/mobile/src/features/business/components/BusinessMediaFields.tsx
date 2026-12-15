import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { BusinessDocumentTypeSchema } from "@ndrs92/contracts";
import { Button, IconButton, Text, useTheme } from "../../../shared/ui/primitives";
import { EventImage } from "../../events/components/EventDetailMedia";
import { FormField } from "../../events/create/EventFormFields";
import { galleryLimit } from "../business-form.helpers";
import { useBusinessFormCopy } from "../business-form.copy";
import type { BusinessAsset, BusinessDocument, BusinessFormPatch, BusinessFormValues, LocalAsset } from "../business-form.types";
import { BusinessFieldError, ChoiceGroup, FormSection } from "./BusinessFormFields";

export function assetUri(asset: BusinessAsset) { return typeof asset === "string" ? asset : asset.uri; }

const imageExtensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function pickedImage(asset: ImagePicker.ImagePickerAsset): LocalAsset | undefined {
  const type = asset.mimeType;
  if (!type || !(type in imageExtensions) || (asset.fileSize ?? 0) > 5 * 1024 * 1024) return undefined;
  const extension = imageExtensions[type as keyof typeof imageExtensions];
  return { uri: asset.uri, type, name: "business-image." + extension };
}

export function BusinessImageFields({ draft, patch, profileError, galleryError, galleryOnly = false }: {
  draft: BusinessFormValues; patch: BusinessFormPatch; profileError?: boolean; galleryError?: boolean; galleryOnly?: boolean;
}) {
  const copy = useBusinessFormCopy();
  const { color, radius, space } = useTheme();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState(false);
  async function pick(onPick: (images: LocalAsset[]) => void, limit = 1) {
    setError(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"], allowsMultipleSelection: limit > 1, selectionLimit: limit,
      });
      if (result.canceled) return;
      const valid = result.assets.flatMap(asset => { const image = pickedImage(asset); return image ? [image] : []; });
      if (valid.length !== result.assets.length || valid.length > limit) { setError(true); return; }
      onPick(valid);
    } catch { setError(true); }
  }
  function thumbnail(asset: BusinessAsset, label: string, cover = false) {
    const uri = assetUri(asset);
    return <Pressable accessibilityRole="imagebutton" accessibilityLabel={label} onPress={() => setPreview(uri)}
      style={{ aspectRatio: cover ? 16 / 9 : 1, borderRadius: radius.md, overflow: "hidden" }}>
      <EventImage key={uri} uri={uri} />
    </Pressable>;
  }
  function tileAction(icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void, disabled?: boolean) {
    return <IconButton accessibilityLabel={label} renderIcon={tint => <Ionicons name={icon} size={19} color={tint} />}
      disabled={disabled} onPress={onPress} />;
  }
  const gallery = draft.gallery;
  function changeImage(index: number, asset: BusinessAsset) {
    patch({ gallery: gallery.map((current, position) => position === index ? asset : current) });
  }
  function reorder(index: number, target: number) {
    const items = [...gallery];
    const [image] = items.splice(index, 1);
    items.splice(target, 0, image);
    patch({ gallery: items });
  }

  return <>
    {!galleryOnly ? <FormSection title={copy.visual}>
      {(["profileImage", "coverImage"] as const).map(field => {
        const image = draft[field];
        return <View key={field} style={{ gap: space[4] }}>
          <Text variant="controlStrong">{copy[field]}{field === "profileImage" ? " *" : ""}</Text>
          {image && <View style={field === "profileImage" ? { width: 96 } : undefined}>
            {thumbnail(image, copy[field], field === "coverImage")}
          </View>}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[8] }}>
            <Button label={image ? copy.replace : copy.add} accessibilityLabel={(image ? copy.replace : copy.add) + " " + copy[field]}
              size="small" variant="secondary" onPress={() => void pick(([selection]) => patch({ [field]: selection }))} />
            {image && <Button label={copy.remove} accessibilityLabel={copy.remove + " " + copy[field]} size="small"
              variant="ghost" onPress={() => patch({ [field]: undefined })} />}
          </View>
          {field === "profileImage" && <BusinessFieldError message={profileError ? copy.required : undefined} />}
        </View>;
      })}
      <BusinessFieldError message={error ? copy.imageLimit : undefined} />
    </FormSection> : <FormSection title={copy.gallery + " · " + gallery.length + "/" + galleryLimit}>
      {Array.from({ length: Math.ceil(gallery.length / 3) }, (_, row) => <View key={row}
        style={{ flexDirection: "row", gap: space[4] }}>
        {Array.from({ length: 3 }, (_, column) => {
          const index = row * 3 + column;
          const asset = gallery[index];
          const label = copy.gallery + " " + (index + 1);
          return <View key={column} style={{ flex: 1, gap: space[4] }}>
            {asset && <>
              {thumbnail(asset, label)}
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
                {tileAction("create-outline", copy.replace + " " + label, () => void pick(([selection]) => changeImage(index, selection)))}
                {tileAction("trash-outline", copy.remove + " " + label, () => patch({ gallery: gallery.filter((_, position) => position !== index) }))}
                {tileAction("arrow-back", copy.previous + " " + label, () => reorder(index, index - 1), index === 0)}
                {tileAction("arrow-forward", copy.next + " " + label, () => reorder(index, index + 1), index === gallery.length - 1)}
              </View>
            </>}
          </View>;
        })}
      </View>)}
      <BusinessFieldError message={error ? copy.imageLimit : galleryError ? copy.invalid : undefined} />
      <Button label={copy.add + " " + copy.gallery} size="small" variant="secondary" disabled={gallery.length >= galleryLimit}
        onPress={() => void pick(images => patch({ gallery: [...gallery, ...images] }), galleryLimit - gallery.length)} />
    </FormSection>}
    <Modal visible={Boolean(preview)} onRequestClose={() => setPreview(undefined)} animationType="fade">
      <SafeAreaView style={{ flex: 1, backgroundColor: color.canvas }} accessibilityViewIsModal>
        <EventImage key={preview} uri={preview} fit="contain" />
        <View style={{ alignSelf: "flex-end", margin: space[12] }}>
          {tileAction("close", copy.close, () => setPreview(undefined))}
        </View>
      </SafeAreaView>
    </Modal>
  </>;
}

export function BusinessDocumentFields({ documents, change }: {
  documents: BusinessFormValues["documents"]; change: (documents: BusinessFormValues["documents"]) => void;
}) {
  const copy = useBusinessFormCopy();
  const { space } = useTheme();
  const [type, setType] = useState<BusinessDocument["type"]>("menu");
  const [name, setName] = useState("");
  const [file, setFile] = useState<LocalAsset>();
  const [error, setError] = useState(false);
  async function pickPDF() {
    setError(false);
    try {
      const selection = await DocumentPicker.getDocumentAsync({ type: "application/pdf", multiple: false, copyToCacheDirectory: true });
      if (selection.canceled) return;
      const item = selection.assets[0];
      if (!item || item.mimeType !== "application/pdf" || (item.size ?? 0) > 10 * 1024 * 1024) { setError(true); return; }
      setFile({ uri: item.uri, type: "application/pdf", name: item.name.toLowerCase().endsWith(".pdf") ? item.name : "business-document.pdf" });
    } catch { setError(true); }
  }
  return <FormSection title={copy.documents}>
    <ChoiceGroup choices={BusinessDocumentTypeSchema.options} value={type} select={setType} label={item => copy[item]} />
    <FormField label={copy.docName} value={name} onChangeText={setName} />
    <Button label={file ? copy.replace + " PDF" : copy.pdf} size="small" variant="secondary" onPress={() => void pickPDF()} />
    {file && <Text variant="metadata">{file.name}</Text>}
    <BusinessFieldError message={error ? copy.pdfLimit : undefined} />
    <Button label={copy.add + " PDF"} size="small" variant="secondary" disabled={!file || !name.trim()}
      onPress={() => {
        if (!file || !name.trim()) return;
        change([...documents, { type, asset: file, name: name.trim() }]);
        setFile(undefined); setName(""); setType("menu");
      }} />
    {documents.map((document, index) => <View key={assetUri(document.asset) + index}
      style={{ flexDirection: "row", gap: space[8], alignItems: "center" }}>
      <Text style={{ flex: 1 }}>{document.name || copy[document.type]} · {copy[document.type]}</Text>
      <IconButton accessibilityLabel={copy.remove + " " + (document.name || copy[document.type])}
        renderIcon={tint => <Ionicons name="trash-outline" color={tint} size={19} />}
        onPress={() => change(documents.filter((_, position) => position !== index))} />
    </View>)}
  </FormSection>;
}
