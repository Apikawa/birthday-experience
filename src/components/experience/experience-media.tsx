import type { RefObject } from "react";

import { birthdayConfig } from "@/config/birthday.config";
import { publicAssetPath } from "@/config/paths";
import type { MusicTrack } from "@/types/birthday";
import type { ExperienceState } from "@/types/experience";

import styles from "./experience-shell.module.css";

type ExperienceMediaProps = {
  state: ExperienceState;
  // Retained for the shell contract; useExperienceMedia() owns audio.src.
  playlist: MusicTrack[];
  activeTrackIndex: number;
  jumpscareVideoRef: RefObject<HTMLVideoElement | null>;
  birthdayAudioRef: RefObject<HTMLAudioElement | null>;
  onJumpscareEnded: () => void;
  onJumpscareError: () => void;
  onBirthdayMusicError: () => void;
  onBirthdayMusicEnded: () => void;
};

export function ExperienceMedia({
  state,
  jumpscareVideoRef,
  birthdayAudioRef,
  onJumpscareEnded,
  onJumpscareError,
  onBirthdayMusicError,
  onBirthdayMusicEnded,
}: ExperienceMediaProps) {
  const isJumpscare = state === "jumpscare";

  return (
    <div
      className={isJumpscare ? styles.mediaLayer : styles.mediaHidden}
      aria-hidden="true"
    >
      <video
        ref={jumpscareVideoRef}
        className={styles.video}
        src={publicAssetPath(birthdayConfig.introduction.videoSrc)}
        playsInline
        preload="metadata"
        tabIndex={-1}
        onEnded={isJumpscare ? onJumpscareEnded : undefined}
        onError={isJumpscare ? onJumpscareError : undefined}
      />

      {/* useExperienceMedia() owns audio.src; do not add a declarative src. */}
      <audio
        ref={birthdayAudioRef}
        preload="metadata"
        onError={onBirthdayMusicError}
        onEnded={onBirthdayMusicEnded}
      />
    </div>
  );
}
