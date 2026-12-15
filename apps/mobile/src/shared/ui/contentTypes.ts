export const contentTypes = {
  event: { icon: "calendar-outline", background: "#B7463C", text: "#FFFFFF" },
  business: { icon: "storefront-outline", background: "#B98635", text: "#161B18" },
  professional: { icon: "briefcase-outline", background: "#608F89", text: "#161B18" },
  community: { icon: "people-outline", background: "#765681", text: "#FFFFFF" },
} as const;

export type ContentType = keyof typeof contentTypes;
