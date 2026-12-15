import { api } from "../../api/clients";
import { API_V1_URL } from "../../config/env";

type UploadFile = { uri: string; name: string; type: string };

export async function uploadBusinessFile(file: UploadFile): Promise<string> {
  const document = file.type === "application/pdf";
  const body = new FormData();
  body.append(document ? "document" : "image", file as unknown as Blob);
  const config = { _retry: true, headers: { "Content-Type": "multipart/form-data" }, timeout: 60000 };
  const response = await api.post<{ data?: string | { url?: string } }>(
    document ? "/upload/document" : "/upload", body, config,
  );
  const url = typeof response.data.data === "string" ? response.data.data : response.data.data?.url;
  if (!url || !/^https?:\/\//i.test(url)) throw new Error("Missing file upload URL");
  return url;
}


export const uploadImage = async (uri: string, token: string) => {
  const upload = async () => {
    const formData = new FormData();

    formData.append("image", {
      uri,
      name: `upload-${Date.now()}.jpg`,
      type: "image/jpeg",
    } as any);

    const res = await fetch(
      `${API_V1_URL}/upload`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      }
    );

    if (!res.ok) {
      throw new Error("Upload failed");
    }

    const data = await res.json();
    return data.data;
  };

  // 🔥 retry automático
  try {
    return await upload();
  } catch {
    console.log("Retrying upload...");
    await new Promise((r) => setTimeout(r, 2000)); // espera 2s
    return await upload();
  }
};
