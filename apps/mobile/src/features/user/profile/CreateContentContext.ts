import { createContext, useContext } from "react";

export const CreateContentContext = createContext<(() => void) | null>(null);

export function useCreateContent() {
  const open = useContext(CreateContentContext);
  if (!open) throw new Error("Create content requires the tab layout");
  return open;
}
