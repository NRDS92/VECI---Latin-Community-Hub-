import { api } from "../../../api/clients";
import { getPublicBusinessBySlug } from "../../business/api/publicBusiness.api";
import { resolveEventBusinessOrganizer } from "./resolveEventBusinessOrganizer";

jest.mock("../../../api/clients", () => ({ api: { get: jest.fn() } }));
jest.mock("../../business/api/publicBusiness.api", () => ({ getPublicBusinessBySlug: jest.fn() }));

const resolve = jest.mocked(getPublicBusinessBySlug);
const list = jest.mocked(api.get);
beforeEach(() => jest.resetAllMocks());

it("returns the public slug only if the organizer ID matches", async () => {
  resolve.mockResolvedValue({ id: "organizer", slug: "canonical" } as Awaited<ReturnType<typeof getPublicBusinessBySlug>>);
  await expect(resolveEventBusinessOrganizer("organizer", "canonical")).resolves.toBe("canonical");
  expect(list).not.toHaveBeenCalled();
});

it("does not navigate to a different business when the entity slug collides", async () => {
  resolve.mockResolvedValue({ id: "other", slug: "collision" } as Awaited<ReturnType<typeof getPublicBusinessBySlug>>);
  list.mockResolvedValue({ data: { data: [] } });
  await expect(resolveEventBusinessOrganizer("organizer", "collision", "Cologne")).resolves.toBeUndefined();
  expect(list).toHaveBeenCalledWith("/public/businesses", { params: { cityId: "Cologne", limit: 20 } });
});
