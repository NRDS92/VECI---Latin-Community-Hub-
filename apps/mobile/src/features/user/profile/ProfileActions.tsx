import { View } from "react-native";
import { Button, useTheme } from "../../../shared/ui/primitives";
import { useCreateContent } from "./CreateContentContext";
import { profileCopy } from "./profile.copy";

export default function ProfileActions({ manage }: { manage: () => void }) {
  const openCreate = useCreateContent();
  const { space } = useTheme();
  const copy = profileCopy();
  return <View style={{ gap: space[8] }}>
    <Button label={copy.create} onPress={openCreate} />
    <Button label={copy.manage} variant="secondary" onPress={manage} />
  </View>;
}
