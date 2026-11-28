
export const EXPERIENCE_STATES = [
  "idle",
  "fake-loading",
  "jumpscare",
  "system-reboot",
  "birthday-reveal",
  "player-identity",
  "creator-showcase",
  "celebration",
] as const;

export type ExperienceState =
  (typeof EXPERIENCE_STATES)[number];

export type ExperienceEvent =
  | "START"
  | "LOADING_COMPLETED"
  | "JUMPSCARE_COMPLETED"
  | "JUMPSCARE_FAILED"
  | "SKIP_JUMPSCARE"
  | "CONTINUE_WITHOUT_JUMPSCARE"
  | "REBOOT_COMPLETED"
  | "CONTINUE_TO_IDENTITY"
  | "CONTINUE_FROM_IDENTITY"
  | "CONTINUE_TO_CELEBRATION";
