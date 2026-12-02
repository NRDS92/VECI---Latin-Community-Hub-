import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ mine: vi.fn(), delete: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock("@/components/auth/ProtectedRoute", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/i18n/navigation", () => ({ Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => <a href={href} {...props}>{children}</a> }));
vi.mock("@/features/freelancers/freelancer.service", () => ({ freelancerService: { mine: mocks.mine, delete: mocks.delete } }));

import MyFreelancersPage from "@/app/[locale]/user/myFreelancers/page";

const profile = {
  id: "freelancer-1",
  slug: "ana-services",
  displayName: "Ana Services",
  headline: "Home repairs",
  description: "Repairs by appointment.",
  category: "home_services",
  specialties: [],
  services: ["Repairs"],
  languages: [],
  cityId: "Cologne",
  country: "Germany",
  serviceArea: [],
  serviceModes: ["at_home"],
  images: { profile: "https://cdn.example.test/profile.jpg", gallery: [] },
  contact: {},
  ownerId: "owner-1",
  moderationStatus: "pending",
  status: "active",
  createdAt: "2026-11-27T10:00:00.000Z",
  updatedAt: "2026-11-27T10:00:00.000Z",
};

describe("My Freelancers deletion flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mine.mockResolvedValue([profile]);
    mocks.delete.mockResolvedValue(undefined);
  });
  afterEach(cleanup);

  it("requires explicit confirmation and allows cancellation", async () => {
    render(<MyFreelancersPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Freelancer.manage.deleteButton" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Freelancer.manage.deleteDialogDescription");
    fireEvent.click(screen.getByRole("button", { name: "Freelancer.manage.deleteCancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions, removes the deleted row and offers another profile", async () => {
    let finish!: () => void;
    mocks.delete.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
    render(<MyFreelancersPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Freelancer.manage.deleteButton" }));
    const confirm = screen.getByRole("button", { name: "Freelancer.manage.deleteConfirm" });
    fireEvent.click(confirm);
    expect(await screen.findByRole("button", { name: "Freelancer.manage.deletePending" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Freelancer.manage.deletePending" }));
    expect(mocks.delete).toHaveBeenCalledTimes(1);
    finish();
    expect(await screen.findByRole("status")).toHaveTextContent("Freelancer.manage.deleteSuccess");
    expect(screen.queryByText("Ana Services")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Freelancer.manage.deleteCreateAnother" })).toHaveAttribute("href", "/freelancer/create");
  });

  it.each([
    [401, "Freelancer.errors.deleteUnauthorized"],
    [403, "Freelancer.errors.deleteForbidden"],
    [404, "Freelancer.errors.deleteNotFound"],
    [undefined, "Freelancer.errors.deleteNetwork"],
  ])("shows a localized error for delete failure %s", async (status, message) => {
    mocks.delete.mockRejectedValue(status === undefined ? new Error("offline") : { response: { status } });
    render(<MyFreelancersPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Freelancer.manage.deleteButton" }));
    fireEvent.click(screen.getByRole("button", { name: "Freelancer.manage.deleteConfirm" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByText("Ana Services")).toBeInTheDocument();
  });
});
