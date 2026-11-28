import type { CreatorChannelSnapshot } from "@/types/creator";

export const creatorChannelSnapshot = {
  channelId: null,
  displayName: null,
  handle: null,
  url: null,
  profileImageUrl: null,
  subscribers: { status: "unavailable", value: null },
  totalViews: { status: "unavailable", value: null },
  videoCount: { status: "unavailable", value: null },
} satisfies CreatorChannelSnapshot;
