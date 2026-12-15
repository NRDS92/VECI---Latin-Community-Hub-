import ContentActionSheet, { type ContentSheetProps } from "./ContentActionSheet";
import { createActions } from "./contentActions";
import { profileCopy } from "./profile.copy";

export default function CreateContentSheet(props: ContentSheetProps) {
  return <ContentActionSheet {...props} title={profileCopy().create} options={createActions} />;
}
