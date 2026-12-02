import { Request, Response } from "express";
import * as discoverService from "./discover.service";
import { Event } from "../events/event.model";
import { Business } from "../business/business.model";
import { Freelancer } from "../freelancer/freelancer.model";
import { MODERATION_STATUS } from "../../shared/constants/moderation";




export const getDiscoverFeed = async (req: Request, res: Response) => {
  try {
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lng = req.query.lng ? Number(req.query.lng) : undefined;
    const date = req.query.date as string | undefined;
    const city = req.query.city as string | undefined;
    const category = req.query.category as string | undefined;
    const type = (req.query.type as "all" | "events" | "business" | "freelancers") || "events";
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const userId = (req as any).user?.id;
    const search = req.query.search as string | undefined;

    const data = await discoverService.getDiscoverFeed({
      lat,
      lng,
      city,
      category,
      type,
      userId,
      page,
      limit,
      search,
      date,
    });

    if (type === "freelancers" || type === "all") {
      res.setHeader("Cache-Control", "no-store");
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("DISCOVER ERROR:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch discover feed",
    });
  }
};

export const getCategories = async (req: Request, res: Response) => {
  try {
    const { type } = req.query;

    let categories: string[] = [];

    if (type === "events") {
      categories = await Event.distinct("category");
    }

    if (type === "business") {
      categories = await Business.distinct("category");
    }

    if (type === "freelancers") {
      categories = await Freelancer.distinct("category");
    }

    if (type === "all") {
      const eventCats = await Event.distinct("category");
      const businessCats = await Business.distinct("category");
      const freelancerCats = await Freelancer.distinct("category");

      categories = [...new Set([...eventCats, ...businessCats, ...freelancerCats])];
    }

    res.json({
      success: true,
      data: categories.map((c) => ({ name: c })),
    });
  } catch (error) {
    console.error("CATEGORY ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

export const getSearchSuggestions = async (req: Request, res: Response) => {
  try {
    const { q = "", type = "all" } = req.query;

    if (!q) {
      return res.json({ success: true, data: [] });
    }

    const escapedQuery = (q as string).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedQuery, "i");

    const [events, businesses, freelancers] = await Promise.all([
      type === "events" || type === "all"
        ? Event.find({
              status: "active",
              "moderation.status": MODERATION_STATUS.APPROVED,
              $or: [
                  { title: regex },
                  { category: regex },
                  { cityId: regex },
              ],
          })
            .limit(5)
            .select("title category cityId")
        : [],

      type === "business" || type === "all"
        ? Business.find({
            $or: [
              { name: regex },
              { category: regex },
              { "location.cityId": regex },
            ],
          })
            .limit(5)
            .select("name category location")
        : [],

      type === "freelancers" || type === "all"
        ? Freelancer.find({ status: "active", "moderation.status": MODERATION_STATUS.APPROVED, $or: [{ displayName: regex }, { headline: regex }, { category: regex }, { cityId: regex }] })
            .limit(5)
            .select("displayName headline category cityId")
        : [],
    ]);

    const suggestions = [
      ...events.map((e) => ({
        id: e._id,
        label: e.title,
        type: "event",
      })),
      ...businesses.map((b) => ({
        id: b._id,
        label: b.name,
        type: "business",
      })),
      ...freelancers.map((f) => ({
        id: f._id,
        label: f.displayName,
        type: "freelancer",
      })),
    ];

    res.json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    console.error("SUGGESTIONS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch suggestions",
    });
  }
};
