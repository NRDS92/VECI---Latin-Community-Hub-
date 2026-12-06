export type EventType = "official" | "community";

export type EventCategory =
    | "party"
    | "food"
    | "culture"
    | "sports"
    | "meetup"
    | "concert";

export interface EventPrice {
    type: "free" | "paid";
    amount?: number;
    currency: "EUR";
}

export interface EventLink {
    label: string;
    url: string;
}

export interface Event {
    _id: string;

    title: string;

    description?: string;

    eventType: EventType;

    category: EventCategory;

    cityId: string;

    images: string[];

    address: string;

    location: {
        type: "Point";
        coordinates: [number, number];
    };

    price?: EventPrice;

    links: EventLink[];

    attachment?: {
        url: string;
        publicId: string;
        name: string;
        size: number;
    };

    status: "active" | "blocked";

    moderation: {
        status: string;
        reviewedBy?: string;
        reviewedAt?: string;
        rejectionReason?: string;
        rejectionComment?: string;
    };

    dateStart: string;

    dateEnd?: string;

    createdBy: string;

    businessId?: string;

    contact?: {
        website?: string;
        instagram?: string;
        whatsapp?: string;
    };

    goodToKnow: string[];

    createdAt: string;

    updatedAt: string;
}
export interface ManagedEvent extends Event {
    slug?: string;
    publicSlug?: string;
    organizer?: { type: "business" | "community"; id: string; name?: string };
    publicationStatus?: "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";
    stats?: { views: number; attendees: number };
}
