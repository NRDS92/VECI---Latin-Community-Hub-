import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import EventForm from "@/components/create/EventForm";
import MyEvents from "@/components/account/favorites/MyEvents";
import type { ManagedEvent } from "@/features/events/events.types";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import de from "@/messages/de.json";

const service = vi.hoisted(() => ({ getOrganizers: vi.fn(), createEvent: vi.fn(), updateEvent: vi.fn(), getManageableEvents: vi.fn(), deleteEvent: vi.fn() }));
vi.mock("@/features/events/events.service", () => ({ eventsService: service }));
vi.mock("@/components/location/LocationSelector", () => ({ default: ({ onChange }: { onChange: (value: object) => void }) =>
    <button type="button" onClick={() => onChange({ placeId: "test", city: "Berlin", country: "Germany", countryCode: "DE", formattedAddress: "1 Main Street, Berlin", latitude: 52.52, longitude: 13.405 })}>Choose test location</button> }));
vi.mock("@/components/upload/ImageUpload", () => ({ default: ({ value, onChange }: { value?: string; onChange: (value: string) => void }) =>
    <button type="button" onClick={() => onChange("https://example.test/event.jpg")}>{value ? "Image selected" : "Choose test image"}</button> }));
vi.mock("@/i18n/navigation", async () => {
    const { useLocale } = await import("next-intl");
    return { Link: ({ href, children }: { href: string; children: React.ReactNode }) => {
        const locale = useLocale();
        return <a href={"/" + locale + href}>{children}</a>;
    } };
});

const extant: ManagedEvent = {
    _id: "event", title: "Existing event", description: "Original details",
    eventType: "community", category: "culture", cityId: "Berlin", address: "Main Street",
    organizer: { type: "community", id: "club", name: "Community Club" },
    status: "active", moderation: { status: "APPROVED" }, publicationStatus: "PUBLISHED", publicSlug: "existing-event", images: [],
    dateStart: "2020-01-01T10:00:00.000Z", createdBy: "another-admin",
    location: { type: "Point", coordinates: [13.405, 52.52] },
    links: [], goodToKnow: [], createdAt: "2020-01-01T10:00:00.000Z", updatedAt: "2020-01-01T10:00:00.000Z",
};

function show(children: React.ReactNode, locale: "en" | "es" | "de" = "en") {
    return render(<NextIntlClientProvider locale={locale} messages={{ en, es, de }[locale]} timeZone="UTC">{children}</NextIntlClientProvider>);
}

afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("Event creation and management", () => {
    it("distinguishes loading, empty and failed organizer lookups", async () => {
        service.getOrganizers.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce([]);
        show(<EventForm />, "es");
        expect(screen.getByRole("status")).toHaveTextContent(es.EventManagement.loadingOrganizers);
        expect(await screen.findByRole("alert")).toHaveTextContent(es.EventManagement.organizerError);
        fireEvent.click(screen.getByRole("button", { name: es.EventManagement.retry }));
        expect(await screen.findByText(es.EventManagement.noOrganizers)).toBeVisible();
        expect(screen.getByRole("link", { name: es.EventManagement.createBusiness })).toHaveAttribute("href", "/es/create/business");
        expect(screen.getByRole("link", { name: es.EventManagement.createCommunity })).toHaveAttribute("href", "/es/create/community");
        expect(screen.getByRole("button", { name: es.EventManagement.create })).toBeDisabled();
    });

    it.each([["business", "official"], ["community", "community"]])("submits canonical %s organizer and derives the event type", async (type, eventType) => {
        service.getOrganizers.mockResolvedValue([{ type, id: "organizer-id", name: "Eligible Organizer", slug: "eligible" }]);
        service.createEvent.mockResolvedValue({ data: { data: { _id: "event" } } });
        show(<EventForm />);
        fireEvent.click(await screen.findByRole("radio", { name: /Eligible Organizer/ }));
        fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New Event" } });
        fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Meet up in Berlin" } });
        fireEvent.change(screen.getByLabelText("Start date and time"), { target: { value: "2099-01-01T10:00" } });
        fireEvent.click(screen.getByRole("button", { name: "Choose test location" }));
        fireEvent.click(screen.getAllByRole("button", { name: "Choose test image" })[0]);
        fireEvent.submit(screen.getByRole("button", { name: "Create an event" }).closest("form")!);
        await waitFor(() => expect(service.createEvent).toHaveBeenCalledTimes(1));
        expect(service.createEvent.mock.calls[0][0]).toMatchObject({ eventType, organizer: { type, id: "organizer-id" } });
        expect(service.createEvent.mock.calls[0][0]).not.toHaveProperty("businessId");
        expect(await screen.findByText("Event submitted for review.")).toBeVisible();
    });

    it("preselects only the eligible Community passed from a profile", async () => {
        service.getOrganizers.mockResolvedValue([{ type: "community", id: "club", name: "Eligible Community", slug: "club" }]);
        const { unmount } = show(<EventForm communityId="club" />);
        expect(await screen.findByRole("radio", { name: /Eligible Community/ })).toBeChecked();
        unmount();
        show(<EventForm communityId="restricted" />);
        expect(await screen.findByRole("radio", { name: /Eligible Community/ })).not.toBeChecked();
        expect(screen.getByRole("button", { name: "Create an event" })).toBeDisabled();
    });

    it("edits a historical event without changing its organizer or price", async () => {
        service.updateEvent.mockResolvedValue({});
        show(<EventForm initial={extant} />);
        expect(screen.getByText("Community Club")).toBeVisible();
        expect(screen.queryByRole("radio")).not.toBeInTheDocument();
        expect(service.getOrganizers).not.toHaveBeenCalled();
        fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Updated event" } });
        fireEvent.submit(screen.getByRole("button", { name: "Save changes" }).closest("form")!);
        await waitFor(() => expect(service.updateEvent).toHaveBeenCalledWith("event", { title: "Updated event" }));
    });

    it("deletes only after explicit confirmation", async () => {
        service.getManageableEvents.mockResolvedValueOnce({ events: [extant], legacy: false }).mockResolvedValue({ events: [], legacy: false });
        service.deleteEvent.mockResolvedValue({});
        const dialogPrototype = HTMLDialogElement.prototype;
        const originalShow = Object.getOwnPropertyDescriptor(dialogPrototype, "showModal");
        const originalClose = Object.getOwnPropertyDescriptor(dialogPrototype, "close");
        Object.defineProperty(dialogPrototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
        Object.defineProperty(dialogPrototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
        try {
            show(<MyEvents />);
            fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
            expect(service.deleteEvent).not.toHaveBeenCalled();
            const dialog = within(screen.getByRole("dialog"));
            fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
            expect(service.deleteEvent).not.toHaveBeenCalled();
            fireEvent.click(screen.getByRole("button", { name: "Delete" }));
            fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));
            await waitFor(() => expect(service.deleteEvent).toHaveBeenCalledWith("event"));
            expect(await screen.findByText("You have no events to manage yet.")).toBeVisible();
        } finally {
            if (originalShow) Object.defineProperty(dialogPrototype, "showModal", originalShow);
            else Reflect.deleteProperty(dialogPrototype, "showModal");
            if (originalClose) Object.defineProperty(dialogPrototype, "close", originalClose);
            else Reflect.deleteProperty(dialogPrototype, "close");
        }
    });

    it("shows a shared event and localized management links", async () => {
        service.getManageableEvents.mockResolvedValue({ events: [extant], legacy: false });
        show(<MyEvents />, "de");
        expect(await screen.findByRole("heading", { name: "Existing event" })).toBeVisible();
        expect(screen.getByRole("link", { name: de.EventManagement.create })).toHaveAttribute("href", "/de/create/event");
        expect(screen.getByRole("link", { name: de.EventManagement.edit })).toHaveAttribute("href", "/de/events/edit/event");
        expect(screen.getByRole("link", { name: de.EventAnalytics.title })).toHaveAttribute("href", "/de/events/analytics/event");
        expect(screen.getByRole("link", { name: de.EventManagement.view })).toHaveAttribute("href", "/de/events/existing-event");
        expect(screen.getByText(de.EventManagement.status.published)).toBeVisible();
    });
});
