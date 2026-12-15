import ContentActionSheet, { type ContentSheetProps } from "./ContentActionSheet";
import { manageActions } from "./contentActions";
import { profileCopy } from "./profile.copy";

export default function ManageContentSheet(props: ContentSheetProps) {
  return <ContentActionSheet {...props} title={profileCopy().manage} options={manageActions} />;
}
