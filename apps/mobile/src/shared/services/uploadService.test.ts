import { uploadImage } from "./uploadService";

jest.mock("../../config/env", () => ({ API_V1_URL: "https://staging-api.example.test/api/v1" }));

describe("shared image upload endpoint", () => {
  const originalFetch = global.fetch;
  const originalFormData = global.FormData;
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { url: "https://cdn.example.test/uploaded.jpg" } }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    global.FormData = class {
      append = jest.fn();
    } as unknown as typeof FormData;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    global.FormData = originalFormData;
  });

  it.each(["business", "freelancer"])("posts %s image uploads to the configured API v1 host", async (consumer) => {
    await expect(uploadImage(`file:///${consumer}.jpg`, "test-token")).resolves.toEqual({
      url: "https://cdn.example.test/uploaded.jpg",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://staging-api.example.test/api/v1/upload",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
      }),
    );
  });
});
