import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import * as controller from "./community.controller";
import lifecycleRoutes from "./community-lifecycle.routes";

import { createAccountRateLimiter } from "../../middleware/auth-rate-limit.middleware";

const router = Router();
const limitMembership = createAccountRateLimiter("community-membership", { limit: 20, windowMs: 60_000 });
const limitWallWrites = createAccountRateLimiter("community-wall", { limit: 30, windowMs: 60_000 });
const limitReports = createAccountRateLimiter("community-report", { limit: 10, windowMs: 60_000 });

// Static paths are registered before parameter routes to avoid shadowing.
router.get("/v2/slug/:slug", controller.publicFoundation);
router.get("/v2/discover", controller.discoverV2);
router.get("/discover", controller.discover);
router.get("/slug/:slug", controller.publicBySlug);

router.use(authMiddleware, (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

router.use("/v2", lifecycleRoutes);
router.post("/v2", controller.createFoundation);
router.patch("/v2/:communityId", controller.updateFoundation);
router.get("/v2/:communityId/owner", controller.ownerFoundation);

router.get("/me", controller.mine);
const limitInteractionNotifications = createAccountRateLimiter("community-interaction-inbox", { limit: 60, windowMs: 60_000 });
router.get("/v2/interaction-notifications", limitInteractionNotifications, controller.listInteractionNotifications);
router.patch("/v2/interaction-notifications/read-all", limitInteractionNotifications, controller.markAllInteractionNotificationsRead);
router.patch("/v2/interaction-notifications/:notificationId/read", limitInteractionNotifications, controller.markInteractionNotificationRead);
router.get("/notifications", controller.listNotifications);
router.patch("/notifications/:notificationId/read", controller.markNotificationRead);
router.post("/", controller.create);
router.get("/:communityId/owner", controller.owner);
router.patch("/:communityId", controller.update);
router.get("/:communityId/membership", controller.membershipStatus);
router.post("/:communityId/membership", limitMembership, controller.join);
router.delete("/:communityId/membership/request", limitMembership, controller.cancelRequest);
router.delete("/:communityId/membership", limitMembership, controller.leave);
router.get("/:communityId/membership/requests", controller.pendingMemberships);
router.get("/:communityId/members", controller.managedMembers);
router.patch("/:communityId/membership/:userId", controller.membershipAction);

router.get("/:communityId/posts", controller.listPosts);
router.post("/:communityId/posts", limitWallWrites, controller.createPost);
router.patch("/:communityId/posts/:postId", limitWallWrites, controller.updatePost);
router.delete("/:communityId/posts/:postId", controller.deletePost);
router.put("/:communityId/posts/:postId/like", limitWallWrites, controller.likePost);
router.delete("/:communityId/posts/:postId/like", limitWallWrites, controller.unlikePost);
router.put("/:communityId/posts/:postId/pin", limitWallWrites, controller.pinPost);
router.delete("/:communityId/posts/:postId/pin", limitWallWrites, controller.unpinPost);
router.post("/:communityId/polls", limitWallWrites, controller.createPoll);
router.put("/:communityId/polls/:postId/vote", limitWallWrites, controller.voteInPoll);
router.post("/:communityId/polls/:postId/close", limitWallWrites, controller.closePoll);
router.get("/:communityId/posts/:postId/comments", controller.listComments);
router.post("/:communityId/posts/:postId/comments", limitWallWrites, controller.createComment);
router.post("/:communityId/reports", limitReports, controller.reportContent);
router.get("/:communityId/reports", controller.listCommunityReports);
router.patch("/:communityId/reports/:reportId", controller.resolveCommunityReport);
router.post("/:communityId/moderate-content", controller.moderateCommunityContent);

export default router;
