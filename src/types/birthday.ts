import type { CreatorIdentityConfig } from "@/types/creator";

export type BirthdayThemeId = "sky-blue";

export interface MusicTrack {
  id: string;
  title: string;
  src: string;
}

export interface BirthdayExperienceConfig {
  recipient: {
    displayName: string;
    age: number;
    occupation: string;
    schoolName: string;

    creator?: CreatorIdentityConfig;
  };

  content: {
    greeting: string;
    subtitle: string;
    message: string;
  };

  introduction: {
    jumpscareEnabled: boolean;
    allowSkip: boolean;
    videoSrc: string;
  };

  assets: {
    portraitSrc: string;
  };

  music: {
    playlist: MusicTrack[];
  };

  celebration: {
    trophyTitle: string;
    nextLevel: number;
  };

  theme: BirthdayThemeId;
}
