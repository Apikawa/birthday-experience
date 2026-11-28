
import type { BirthdayExperienceConfig } from "@/types/birthday";
import type {
  ExperienceEvent,
  ExperienceState,
} from "@/types/experience";

type IntroductionConfig = Pick<
  BirthdayExperienceConfig["introduction"],
  "jumpscareEnabled" | "allowSkip"
>;

export function transitionExperience(
  currentState: ExperienceState,
  event: ExperienceEvent,
  introduction: IntroductionConfig,
  creatorShowcaseEnabled = false,
): ExperienceState {
  switch (currentState) {
    case "idle": {
      if (event === "START") {
        return "fake-loading";
      }

      break;
    }

    case "fake-loading": {
      if (event === "LOADING_COMPLETED") {
        return introduction.jumpscareEnabled
          ? "jumpscare"
          : "system-reboot";
      }

      break;
    }

    case "jumpscare": {
      if (event === "JUMPSCARE_COMPLETED") {
        return "system-reboot";
      }

      if (event === "JUMPSCARE_FAILED") {
        return "system-reboot";
      }

      if (event === "CONTINUE_WITHOUT_JUMPSCARE") {
        return "system-reboot";
      }

      if (
        event === "SKIP_JUMPSCARE" &&
        introduction.allowSkip
      ) {
        return "system-reboot";
      }

      break;
    }

    case "system-reboot": {
      if (event === "REBOOT_COMPLETED") {
        return "birthday-reveal";
      }

      break;
    }

    case "birthday-reveal": {
      if (event === "CONTINUE_TO_IDENTITY") {
        return "player-identity";
      }

      break;
    }

    case "player-identity": {
      if (event === "CONTINUE_FROM_IDENTITY") {
        return creatorShowcaseEnabled
          ? "creator-showcase"
          : "celebration";
      }

      if (event === "CONTINUE_TO_CELEBRATION") {
        return "celebration";
      }

      break;
    }

    case "creator-showcase": {
      if (event === "CONTINUE_TO_CELEBRATION") {
        return "celebration";
      }

      break;
    }

    case "celebration": {
      break;
    }

    default: {
      break;
    }
  }

  // Invalid transitions preserve the current state.
  return currentState;
}
