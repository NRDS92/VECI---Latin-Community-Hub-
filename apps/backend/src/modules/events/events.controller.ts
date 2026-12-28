import { Request, Response } from "express";
import { EventOrganizerAnalyticsAudienceCountsResponseSchema, EventOrganizerAnalyticsAudienceResponseSchema } from "@ndrs92/contracts";
import * as eventsService from "./events.service";
import { createEventSchema, updateEventSchema  } from "./events.validation";
import { catchAsync } from "../../utils/catchAsync";
import { AppError } from "../../shared/errors/AppError";
import { Event } from "../events/event.model";
import { getOrganizerEventAnalytics } from "../event-analitycs/eventOrganizerAnalytics.service";
import { withheldAudienceCounts } from "../../shared/audience-analytics/audience-scheduled-fixture";
import { readIsolatedEventDisclosure } from "../event-analitycs/eventAudience.disclosure";
import { audienceConsentAvailable } from "../users/user.service";
import { EventAnalytics } from "../event-analitycs/eventAnalytics.model";
import { User } from "../users/user.model";
import mongoose from "mongoose";
import fs from "fs-extra";
import { cancelEventAttendance, registerForEvent, trackEventAction } from "../event-analitycs/eventAnalytics.service";


// CREATE EVENT
export const createEvent = catchAsync(async (req: Request, res: Response) => {
    delete req.body.organizerId;
    delete req.body.createdBy;
    delete req.body.stats;
    delete req.body.status;
    const parsedData = createEventSchema.parse(req.body);
    const userId = (req as any).user.id;
    const event = await eventsService.createEvent(
        parsedData,
        userId
    );
    res.status(201).json({
        "success": true,
        "message": "Event submitted successfully and is pending review.",
        "data": event
    });
});

export const getEventOrganizers = catchAsync(async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const data = await eventsService.getAvailableEventOrganizers(userId);
    res.json({ success: true, data });
});

//  NEARBY EVENTS
export const getNearbyEvents = catchAsync(async (req: Request, res: Response) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Number(req.query.radius) || 10000;
    if (!lat || !lng) {
        throw new AppError("lat and lng are required", 400, "VALIDATION_ERROR");
    }
    const events = await eventsService.getNearbyEvents(lat, lng, { radius });
    res.json({
        success: true,
        data: events,
    });
});

// 📦 GET ALL
export const getEvents = catchAsync(async (_req: Request, res: Response) => {
    const events = await eventsService.getEvents();
    res.json({
        success: true,
        data: events,
    });
});

//  GET BY ID
export const getEventById = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;
    const event = await eventsService.getEventById(id, userId);
    if (!event) {
        throw new AppError("Event not found", 404, "NOT_FOUND");
    }
    res.setHeader("Cache-Control", "private, no-store");
    let userContext = null;
    if (userId) {
        const [isAttending, user] = await Promise.all([
            EventAnalytics.isUserAttending(
                new mongoose.Types.ObjectId(id),
                new mongoose.Types.ObjectId(userId)
            ),
            User.findById(userId).select("favorites").lean(),
        ]);
        const isFavorite = user?.favorites?.some(
            (favId: any) => favId.toString() === id
        );
        userContext = {
            isAttending,
            isFavorite: !!isFavorite,
        };
    }
    res.json({
        success: true,
        data: {
            ...event,
            userContext,
        },
    });
});

//  MY EVENTS
export const getMyEvents = catchAsync(async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const events = await eventsService.getEventsByUser(userId);
    res.json({
        success: true,
        data: events,
    });
});

export const getManageableEvents = catchAsync(async (req: Request, res: Response) => {
    const userId = (req as Request & { user: { id: string } }).user.id;
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, data: await eventsService.getManageableEvents(userId) });
});

//  UPDATE
export const updateEvent = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const userId = (req as any).user.id;
    const { id } = req.params;
    // 🔥 campos permitidos SOLAMENTE
    const allowedFields = [
        "title",
        "description",
        "images",
        "category",
        "address",
        "cityId",
        "dateStart",
        "dateEnd",
        "contact",
        "goodToKnow",
        "price",
        "links",
        "latitude",
        "longitude",
    ];
    const filteredBody: any = {};
    for (const key of allowedFields) {
        if (req.body[key] !== undefined) {
            filteredBody[key] = req.body[key];
        }
    }
    const parsedData = updateEventSchema.parse(filteredBody);
    const updatedEvent = await eventsService.updateEvent(
        id,
        userId,
        parsedData
    );
    res.json({
        success: true,
        data: updatedEvent,
    });
});

export const organizerAnalytics = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    res.setHeader("Cache-Control", "private, no-store");
    const data = await getOrganizerEventAnalytics(req.params.id, (req as any).user.id);
    if (audienceConsentAvailable() && req.query.audience === "counts") {
        res.json(EventOrganizerAnalyticsAudienceCountsResponseSchema.parse({
            success: true, data: { ...data, audienceCounts: withheldAudienceCounts() },
        }));
        return;
    }
    if (audienceConsentAvailable() && req.query.audience === "1") {
        res.json(EventOrganizerAnalyticsAudienceResponseSchema.parse({
            success: true, data: { ...data, audience: await readIsolatedEventDisclosure(req.params.id) },
        }));
        return;
    }
    res.json({ success: true, data });
});

export const trackView = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const userId = (req as any).user?.id;
    const { views } = await trackEventAction({ eventId: req.params.id, userId, action: "view" });
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data: { views } });
});

export const cancelAttendance = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    await cancelEventAttendance(req.params.id, (req as any).user.id);
    const event = await Event.findById(req.params.id).select("stats.attendees").lean();
    res.json({ success: true, data: { attendees: event?.stats?.attendees ?? 0, isAttending: false } });
});

export const attendEvent = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user.id;
    const result = await registerForEvent(id, userId);
    const event = await Event.findById(id).select("stats.attendees").lean();

    res.json({
        success: true,
        data: { attendees: event?.stats?.attendees ?? 0, isAttending: true },
        message: result.already
            ? "Already attending"
            : "Attending confirmed",
    });
});
//  DELETE
export const deleteEvent = catchAsync(async (req: Request<{ id: string }>, res: Response) => {
    const userId = (req as any).user.id;
    const { id } = req.params;

    await eventsService.deleteEvent(id, userId);

    res.json({
        success: true,
        message: "Event deleted",
    });
});

// EVENTS BY BUSINESS
export const getEventsByBusiness = catchAsync(async (req: Request<{ businessId: string }>, res: Response) => {
    const { businessId } = req.params;

    const events = await eventsService.getEventsByBusiness(businessId);

    res.json({
        success: true,
        data: events,
    });
});

export const uploadEventAttachment = catchAsync(
    async (req: Request<{ id: string }>, res: Response) => {
        const { id } = req.params;
        const userId = (req as any).user.id;
        const file = req.file;

        if (!file) {
            throw new AppError(
                "No PDF file uploaded",
                400,
                "NO_FILE"
            );
        }

        const event = await Event.findById(id);

        if (!event) {
            throw new AppError(
                "Event not found",
                404,
                "NOT_FOUND"
            );
        }

        if (!(await eventsService.canManageEvent(event as any, userId))) {
            throw new AppError(
                "Only the event organizer can upload the attachment",
                403,
                "UNAUTHORIZED"
            );
        }

        try {
            const attachment =
                await eventsService.uploadEventAttachment(
                    event,
                    file,
                    userId,
                );

            console.log("🔥 ATTACHMENT RETURNED:", attachment);

            const verifyEvent = await Event
                .findById(id)
                .lean();

            console.log(
                "🔥 ATTACHMENT FROM DATABASE:",
                verifyEvent?.attachment
            );

            return res.json({
                success: true,
                data: attachment,
            });

        } finally {
            await fs.remove(file.path);
        }
    }
);
