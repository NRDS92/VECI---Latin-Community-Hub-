import { useState } from "react";
import { Modal, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Button, Text, useTheme } from "../../../shared/ui/primitives";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: string) => void;
  title: string;
  confirm: string;
  cancel: string;
};

export default function DatePickerModal({ visible, onClose, onSelect, title, confirm, cancel }: Props) {
  const [date, setDate] = useState(new Date());
  const { color, space, radius } = useTheme();
  return (
    <Modal visible={visible} transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: "#00000080" }}>
        <View accessibilityViewIsModal style={{
          backgroundColor: color.surface, margin: space[16], borderRadius: radius.lg,
          padding: space[16], gap: space[12],
        }}>
          <Text variant="headingMd">{title}</Text>
          <DateTimePicker value={date} mode="date" onChange={(_, selected) => { if (selected) setDate(selected); }} />
          <Button label={confirm} onPress={() => { onSelect(date.toISOString()); onClose(); }} />
          <Button label={cancel} variant="secondary" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
