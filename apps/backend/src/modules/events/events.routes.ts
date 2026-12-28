import { Router, type Request } from "express";

import * as eventsController from "./events.controller";

import { authMiddleware, optionalAuthMiddleware } from "../../middleware/auth.middleware";



import { uploadPdfFile } from "../../middleware/upload.middleware";

import { createAccountRateLimiter, limitAnonymousEventView } from "../../middleware/auth-rate-limit.middleware";

const router = Router();
const limitRegistration = createAccountRateLimiter("event-registration", { limit: 30, windowMs: 60_000 });

router.get(
    "/me",
    authMiddleware,
    eventsController.getMyEvents
);

router.get("/me/manageable", authMiddleware, eventsController.getManageableEvents);

router.get(
    "/organizers",
    authMiddleware,
    eventsController.getEventOrganizers
);

router.get(
    "/",
    eventsController.getEvents
);

router.get(
    "/nearby",
    eventsController.getNearbyEvents
);

// ESPECÍFICAS

router.post(
    "/:id/attend",
    authMiddleware,
    limitRegistration,
    eventsController.attendEvent
);

router.post(
    "/:id/attachment",
    authMiddleware,
    uploadPdfFile.single("attachment"),
    eventsController.uploadEventAttachment
);

router.post(
    "/:id/view",
    optionalAuthMiddleware,
    (req, res, next) => (req as Request & { user?: unknown }).user ? next() : limitAnonymousEventView(req, res, next),
    eventsController.trackView
);

router.delete("/:id/attend", authMiddleware, limitRegistration, eventsController.cancelAttendance);

router.get("/:id/analytics", authMiddleware, eventsController.organizerAnalytics);

// GENERAL

router.get(
    "/:id",
    optionalAuthMiddleware,
    eventsController.getEventById
);

router.post(
    "/",
    authMiddleware,
    eventsController.createEvent
);

router.delete(
    "/:id",
    authMiddleware,
    eventsController.deleteEvent
);

router.patch(
    "/:id",
    authMiddleware,
    eventsController.updateEvent
);

export default router;
