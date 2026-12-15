import { api } from "../../../api/clients";

export const uploadEventImage = async (uri: string): Promise<string> => {
  const body = new FormData();
  body.append("image", { uri, name: "event.jpg", type: "image/jpeg" } as unknown as Blob);
  const config = { _retry: true, headers: { "Content-Type": "multipart/form-data" } };
  const { data } = await api.post<{ success: boolean; data: string }>("/upload", body, config);
  if (!data.success || typeof data.data !== "string") throw new Error("Image upload failed");
  return data.data;
};
