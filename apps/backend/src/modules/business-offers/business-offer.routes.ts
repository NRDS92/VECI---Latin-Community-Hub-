import { json, Router, type Request, type RequestHandler } from "express";
import {
  BusinessOfferAdminModerationResponseSchema, BusinessOfferAdminPromotionListResponseSchema, BusinessOfferModerationRequestSchema, BusinessOfferReportRequestSchema, ResourceRevisionSchema,
  OwnerBusinessOfferCapabilitiesResponseSchema, type BusinessOfferTransition,
} from "@ndrs92/contracts";
import { authMiddleware } from "../../middleware/auth.middleware";
import { AppError } from "../../shared/errors/AppError";
import {
  inspectOfferModeration, listAdminPromotions, listOwnerPromotions, readOwnerOffer, readOwnerOfferCapabilities, readPublicMenu, readPublicPromotions,
  reportOffer, saveOfferDraft, transitionOffer, type OfferIdentity,
} from "./business-offer.service";
import { offerId, ownerBusiness, requireMenuAssetProvider, staleOffer } from "./business-offer-policy";
import type { OfferKind } from "./business-offer.model";

function revisionHeader(req: Request): number {
  const match = /^"([1-9]\d*)"$/.exec(req.get("If-Match") ?? "");
  if (!req.get("If-Match")) throw new AppError("If-Match is required", 428, "BUSINESS_OFFER_REVISION_REQUIRED");
  const parsed = ResourceRevisionSchema.safeParse(match ? Number(match[1]) : NaN);
  if (!parsed.success) throw staleOffer();
  return parsed.data;
}

function param(req: Request, name: string) {
  const value = req.params[name];
  if (typeof value !== "string") throw new AppError("Invalid resource ID", 400, "INVALID_ID");
  return value;
}

function identity(req: Request, kind: OfferKind, collection = false): OfferIdentity {
  return { kind, businessId: param(req, "businessId"),
    resourceId: kind === "promotion" && !collection ? param(req, "promotionId") : undefined };
}

function actor(req: Request) {
  const id = (req as Request & { user?: { id?: string } }).user?.id;
  if (!id) throw new AppError("Authentication required", 401, "NO_TOKEN");
  return id;
}

const parseOfferJson = json({ limit: "1mb" });
const offerJson: RequestHandler = (req, res, next) => {
  parseOfferJson(req, res, (error?: { type?: string }) => {
    if (error?.type === "entity.too.large") return next(new AppError("Request body exceeds limit", 413, "BUSINESS_OFFER_LIMIT"));
    if (error?.type === "entity.parse.failed") return next(new AppError("Invalid request data", 400, "VALIDATION_ERROR"));
    return next(error);
  });
};
function noStore(...handlers: RequestHandler[]): RequestHandler[] {
  return [(_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("Access-Control-Expose-Headers", "ETag");
    next();
  }, offerJson, ...handlers];
}

function respond(
  handler: (req: Request) => Promise<object>,
  status = 200,
): RequestHandler {
  return async (req, res) => {
    const data = await handler(req);
    if ("revision" in data && typeof data.revision === "number") res.set("ETag", '"' + data.revision + '"');
    res.status(status).json({ success: true, data });
  };
}

const menu = "/:businessId/menu";
const promotions = "/:businessId/promotions";
const promotion = promotions + "/:promotionId";
export const publicBusinessOffers = Router();
publicBusinessOffers.get(menu, ...noStore(respond(req => readPublicMenu(param(req, "businessId")))));
publicBusinessOffers.get(promotions, ...noStore(respond(req => readPublicPromotions(param(req, "businessId")))));

export const ownerBusinessOffers = Router();
for (const [kind, path, collection] of [
  ["menu", menu, false], ["promotion", promotions, true], ["promotion", promotion, false],
] as const) {
  ownerBusinessOffers.get(path + "/capabilities", ...noStore(authMiddleware, respond(async req => {
    const data = await readOwnerOfferCapabilities(identity(req, kind, collection), actor(req));
    return OwnerBusinessOfferCapabilitiesResponseSchema.parse({ success: true, data }).data;
  })));
}
ownerBusinessOffers.get(menu, ...noStore(authMiddleware, respond(req => readOwnerOffer(identity(req, "menu"), actor(req)))));
ownerBusinessOffers.put(menu, ...noStore(authMiddleware, respond(req => {
  const create = req.get("If-None-Match") === "*";
  if (create && req.get("If-Match")) throw new AppError("Use one revision precondition", 400, "BUSINESS_OFFER_INVALID_PRECONDITION");
  return saveOfferDraft(identity(req, "menu"), actor(req), req.body, create ? null : revisionHeader(req));
})));
ownerBusinessOffers.get(promotions, ...noStore(authMiddleware, respond(req => {
  const cursor = req.query.cursor;
  if (cursor !== undefined && typeof cursor !== "string") throw new AppError("Invalid cursor", 400, "INVALID_ID");
  return listOwnerPromotions(param(req, "businessId"), actor(req), cursor);
})));
ownerBusinessOffers.post(promotions, ...noStore(authMiddleware, respond(req => {
  const key = req.get("Idempotency-Key");
  if (!key || !/^[A-Za-z0-9._-]{8,100}$/.test(key)) {
    throw new AppError("Valid Idempotency-Key is required", 400, "BUSINESS_PROMOTION_IDEMPOTENCY_REQUIRED");
  }
  return saveOfferDraft(identity(req, "promotion", true), actor(req), req.body, null, key);
}, 201)));
ownerBusinessOffers.get(promotion, ...noStore(authMiddleware, respond(req => readOwnerOffer(identity(req, "promotion"), actor(req)))));
ownerBusinessOffers.put(promotion, ...noStore(authMiddleware, respond(req =>
  saveOfferDraft(identity(req, "promotion"), actor(req), req.body, revisionHeader(req)))));
ownerBusinessOffers.post(menu + "/assets", ...noStore(authMiddleware, respond(async req => {
  await ownerBusiness(offerId(param(req, "businessId")), actor(req));
  return requireMenuAssetProvider();
})));
ownerBusinessOffers.get(menu + "/assets/:assetId/preview", ...noStore(authMiddleware, respond(async req => {
  await ownerBusiness(offerId(param(req, "businessId")), actor(req));
  return requireMenuAssetProvider();
})));

function ownerTransition(kind: OfferKind, action: BusinessOfferTransition) {
  return noStore(authMiddleware, respond(req => transitionOffer(identity(req, kind), actor(req), revisionHeader(req), action)));
}
for (const [kind, path] of [["menu", menu], ["promotion", promotion]] as const) {
  ownerBusinessOffers.delete(path, ...ownerTransition(kind, "remove"));
  for (const action of ["publish", "withdraw", "recover"] as const) {
    ownerBusinessOffers.post(path + "/" + action, ...ownerTransition(kind, action));
  }
  publicBusinessOffers.post(path + "/reports", ...noStore(authMiddleware, respond(req =>
    reportOffer(identity(req, kind), actor(req), BusinessOfferReportRequestSchema.parse(req.body).reason), 201)));
}
ownerBusinessOffers.post(promotion + "/pause", ...ownerTransition("promotion", "pause"));
ownerBusinessOffers.post(promotion + "/resume", ...ownerTransition("promotion", "resume"));

// Mounted only inside the existing authenticated platform administration router.
export const adminBusinessOffers = Router();
adminBusinessOffers.get(promotions, ...noStore(respond(async req => {
  const cursor = req.query.cursor;
  if (cursor !== undefined && typeof cursor !== "string") throw new AppError("Invalid cursor", 400, "INVALID_ID");
  const data = await listAdminPromotions(param(req, "businessId"), cursor);
  return BusinessOfferAdminPromotionListResponseSchema.parse({ success: true, data }).data;
})));
for (const [kind, path] of [["menu", menu], ["promotion", promotion]] as const) {
  adminBusinessOffers.get(path + "/moderation", ...noStore(respond(async req => BusinessOfferAdminModerationResponseSchema.parse({ success: true,
    data: await inspectOfferModeration(identity(req, kind)) }).data)));
  for (const action of ["hide", "restore"] as const) {
    adminBusinessOffers.post(path + "/" + action, ...noStore(respond(req => transitionOffer(
      identity(req, kind), actor(req), revisionHeader(req), action, BusinessOfferModerationRequestSchema.parse(req.body).reason,
    ))));
  }
}
