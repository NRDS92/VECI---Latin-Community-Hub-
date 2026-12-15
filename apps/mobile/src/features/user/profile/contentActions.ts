import type { Href } from "expo-router";
import type { ContentType } from "../../../shared/ui/contentTypes";
import type { profileCopy } from "./profile.copy";

type Action = { type: ContentType; label: keyof ReturnType<typeof profileCopy>; href: Href };
export const createActions = [
  { type: "event", label: "createEvent", href: "/(tabs)/create-event" },
  { type: "business", label: "createBusiness", href: "/business/CreateBusinessScreen" },
  { type: "professional", label: "createProfessional", href: "/freelancer/create" },
  { type: "community", label: "createCommunity", href: "/community/create" },
] as const satisfies readonly Action[];
export const manageActions = [
  { type: "event", label: "myEvents", href: "/profile/my-events" },
  { type: "business", label: "myBusinesses", href: "/business/MyBusinessesScreen" },
  { type: "professional", label: "myProfessional", href: "/freelancer/my" },
  { type: "community", label: "myCommunities", href: "/community/my" },
] as const satisfies readonly Action[];
