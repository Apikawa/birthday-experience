import creatorChannelConfig from "@/config/creator-channel.config.json";

import type { BirthdayExperienceConfig } from "@/types/birthday";
import type { CreatorPlatform } from "@/types/creator";

const creator = {
  ...creatorChannelConfig,
  platform: creatorChannelConfig.platform as CreatorPlatform,
  handle: creatorChannelConfig.handle?.trim() || undefined,
  channelId: creatorChannelConfig.channelId?.trim() || undefined,
  channelUrl: creatorChannelConfig.channelUrl?.trim() || undefined,
};

export const birthdayConfig = {
  recipient: {
    displayName: "RASHYA FAHREZZY",
    age: 17,
    occupation: "Vocational School Student",
    schoolName: "SMK MEKARWANGI INSAN CENDEKIA",

    creator,
  },

  content: {
    greeting: "Happy Birthday!",
    subtitle: "LEVEL 17 — A NEW CHAPTER",
    message: "May this year bring plenty of new experiences and achievements. Walaupun Ulang tahunya kemarin tapi web nya baru jadi sekarang, Keep growing and keep grinding!",
  },

  introduction: {
    jumpscareEnabled: true,
    allowSkip: true,
    videoSrc: "/videos/jumpscare.mp4",
  },

  assets: {
    portraitSrc: "/images/recipient-portrait.jpg",
  },

  music: {
    playlist: [
      {
        id: "birthday-music",
        title: "Birthday music",
        src: "/audio/birthday-music.mp3",
      },
    ],
  },

  celebration: {
    trophyTitle: "LEVEL 17 ACHIEVEMENT",
    nextLevel: 18,
  },

  theme: "sky-blue",
} satisfies BirthdayExperienceConfig;
