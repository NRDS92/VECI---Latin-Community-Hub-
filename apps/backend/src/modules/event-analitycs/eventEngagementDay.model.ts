import { model, Schema, type ClientSession } from "mongoose";

const schema = new Schema({
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  day: { type: String, required: true },
  anonymousViews: { type: Number, default: 0 },
  authenticatedViews: { type: Number, default: 0 },
  confirmations: { type: Number, default: 0 },
  cancellations: { type: Number, default: 0 },
});

schema.index({ eventId: 1, day: 1 }, { unique: true });

export const EventEngagementDay = model("EventEngagementDay", schema);

export async function incrementEventEngagementDay(
  eventId: string,
  metric: "anonymousViews" | "authenticatedViews" | "confirmations" | "cancellations",
  session: ClientSession,
) {
  const day = new Date().toISOString().slice(0, 10);
  await EventEngagementDay.updateOne({ eventId, day }, { $inc: { [metric]: 1 } }, { upsert: true, session });
}
