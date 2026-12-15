import { api } from "../../../api/clients";

export type EventPDF = { uri: string; name: string };
export async function uploadEventPDF(id: string, pdf: EventPDF) {
  const body = new FormData();
  body.append("attachment", { ...pdf, type: "application/pdf" } as unknown as Blob);
  const config = { _retry: true, headers: { "Content-Type": "multipart/form-data" } };
  await api.post("/events/" + encodeURIComponent(id) + "/attachment", body, config);
}
