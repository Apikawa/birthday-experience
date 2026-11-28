export type CreatorPlatform = "YouTube";

export interface CreatorIdentityConfig {
  platform: CreatorPlatform;
  handle?: string;
  channelId?: string;
  channelUrl?: string;
}

export type CreatorMetricStatus =
  | "available"
  | "hidden"
  | "unavailable";

export interface CreatorMetric {
  status: CreatorMetricStatus;
  value: number | null;
}

export interface CreatorChannelSnapshot {
  channelId: string | null;
  displayName: string | null;
  handle: string | null;
  url: string | null;
  profileImageUrl: string | null;
  subscribers: CreatorMetric;
  totalViews: CreatorMetric;
  videoCount: CreatorMetric;
}
