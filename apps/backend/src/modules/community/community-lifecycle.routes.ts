import { Router, type Request } from "express";
import { AppError } from "../../shared/errors/AppError";
import { catchAsync } from "../../utils/catchAsync";
import * as lifecycle from "./community-lifecycle.service";
import { listSuspensionNotices } from "./community-suspension.service";

const param = (req: Request, key: string) => {
  const value = req.params[key];
  return typeof value === "string" ? value : "";
};
const actor = (req: Request) => {
  const id = (req as Request & { user?: { id: string } }).user?.id;
  if (!id) throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  return id;
};

const router = Router();
router.get("/notifications/suspensions", catchAsync(async (req, res) =>
  res.json(await listSuspensionNotices(actor(req)))));
router.post("/:communityId/lifecycle/transfers", catchAsync(async (req, res) =>
  res.status(201).json(await lifecycle.createTransfer(param(req, "communityId"), actor(req), req.body))));
router.get("/:communityId/lifecycle/transfers/:requestId", catchAsync(async (req, res) =>
  res.json(await lifecycle.readTransfer(param(req, "communityId"), param(req, "requestId"), actor(req)))));
router.post("/:communityId/lifecycle/transfers/:requestId/consent", catchAsync(async (req, res) =>
  res.json(await lifecycle.decideTransfer(param(req, "communityId"), param(req, "requestId"), actor(req), req.body))));

router.get("/:communityId/lifecycle", catchAsync(async (req, res) =>
  res.json(await lifecycle.readLifecycle(param(req, "communityId"), actor(req)))));
router.post("/:communityId/lifecycle/recoveries", catchAsync(async (req, res) =>
  res.status(201).json(await lifecycle.createRecovery(param(req, "communityId"), actor(req), req.body))));
router.get("/:communityId/lifecycle/recoveries/:requestId", catchAsync(async (req, res) =>
  res.json(await lifecycle.readRecovery(param(req, "communityId"), param(req, "requestId"), actor(req)))));
router.post("/:communityId/lifecycle/recoveries/:requestId/consent", catchAsync(async (req, res) =>
  res.json(await lifecycle.decideRecovery(param(req, "communityId"), param(req, "requestId"), actor(req), req.body))));

export const adminLifecycleRoutes = Router();
adminLifecycleRoutes.use((_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});
adminLifecycleRoutes.get("/:communityId/lifecycle", catchAsync(async (req, res) =>
  res.json(await lifecycle.readLifecycle(param(req, "communityId"), actor(req), true))));
adminLifecycleRoutes.get("/:communityId/lifecycle/recoveries/:requestId", catchAsync(async (req, res) =>
  res.json(await lifecycle.readRecovery(param(req, "communityId"), param(req, "requestId"), actor(req), true))));
adminLifecycleRoutes.post("/:communityId/lifecycle/recoveries/:requestId/review", catchAsync(async (req, res) =>
  res.json(await lifecycle.decideRecovery(param(req, "communityId"), param(req, "requestId"), actor(req), req.body, true))));

router.get("/:communityId/lifecycle/closures", catchAsync(async (req, res) =>
  res.json(await lifecycle.readCurrentClosure(param(req, "communityId"), actor(req)))));
router.post("/:communityId/lifecycle/closures", catchAsync(async (req, res) =>
  res.status(201).json(await lifecycle.createClosure(param(req, "communityId"), actor(req), req.body))));
router.get("/:communityId/lifecycle/closures/:requestId", catchAsync(async (req, res) =>
  res.json(await lifecycle.readClosure(param(req, "communityId"), param(req, "requestId"), actor(req)))));
adminLifecycleRoutes.get("/:communityId/lifecycle/closures/:requestId", catchAsync(async (req, res) =>
  res.json(await lifecycle.readClosure(param(req, "communityId"), param(req, "requestId"), actor(req), true))));
adminLifecycleRoutes.post("/:communityId/lifecycle/closures/:requestId/review", catchAsync(async (req, res) =>
  res.json(await lifecycle.reviewClosure(param(req, "communityId"), param(req, "requestId"), actor(req), req.body))));

export default router;
