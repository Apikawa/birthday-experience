"use client";

import { birthdayConfig } from "@/config/birthday.config";
import { creatorChannelSnapshot } from "@/data/creator-channel.generated";
import type { ExperienceState } from "@/types/experience";
import type { MediaPlaybackStatus } from "@/types/media";

import { CreatorShowcaseView } from "./creator-showcase-view";
import showcaseStyles from "./creator-showcase-view.module.css";
import {
  BirthdayGreetingSection,
  FinalCelebrationSection,
  PlayerIdentitySection,
} from "./journey-sections";
import type { CelebrationPreparationStage } from "./lazy-celebration-scene";
import { isMusicPlayerVisible } from "./music-player";
import styles from "./experience-shell.module.css";

type ExperienceViewProps = {
  state: ExperienceState;
  jumpscareStatus: MediaPlaybackStatus;
  onStart: () => void;
  onRetryJumpscare: () => void;
  onSkipJumpscare: () => void;
  onContinueWithoutJumpscare: () => void;
  onContinueToIdentity: () => void;
  onContinueFromIdentity: () => void;
  onContinueToCelebration: () => void;
  onExploreFullExperience: () => void;
  preparationStage: CelebrationPreparationStage;
  showSceneFallback: boolean;
};

function formatPlaybackStatus(status: MediaPlaybackStatus): string {
  const labels: Record<MediaPlaybackStatus, string> = {
    idle: "Not played yet",
    loading: "Loading",
    playing: "Playing",
    blocked: "Blocked",
    paused: "Paused",
    ended: "Finished",
    error: "Not Available",
  };

  return labels[status];
}

function describePreparationStage(
  stage: CelebrationPreparationStage,
): string {
  const descriptions: Record<CelebrationPreparationStage, string> = {
    "loading-module": "Loading 3D components…",
    "creating-context": "Initializing WebGL…",
    "preparing-scene": "Preparing the environment…",
    "compiling-shaders": "Compiling shaders…",
    "rendering-first-frame": "Rendering the trophy…",
    ready: "Celebration ready.",
    fallback: "Continuing with the lightweight trophy…",
    error: "Continuing with the lightweight trophy…",
  };

  return descriptions[stage];
}

export function ExperienceView({
  state,
  jumpscareStatus,
  onStart,
  onRetryJumpscare,
  onSkipJumpscare,
  onContinueWithoutJumpscare,
  onContinueToIdentity,
  onContinueFromIdentity,
  onContinueToCelebration,
  onExploreFullExperience,
  preparationStage,
  showSceneFallback,
}: ExperienceViewProps) {
  const hasMusicDock = isMusicPlayerVisible(state);

  const viewClass = (variant: string) =>
    hasMusicDock
      ? `${styles.view} ${variant} ${styles.withMusicDock}`
      : `${styles.view} ${variant}`;

  switch (state) {
    case "idle": {
      return (
        <section
          className={viewClass(styles.introView)}
          aria-labelledby="experience-title"
        >
          <div className={styles.introLayout}>
            <div className={styles.introCopy}>
              <p className={styles.eyebrow}>
                {birthdayConfig.content.subtitle}
              </p>

              <h1 id="experience-title" className={styles.displayTitle}>
                {birthdayConfig.content.greeting}
              </h1>

              <p className={styles.introText}>
                A short birthday experience for{" "}
                {birthdayConfig.recipient.displayName}.
              </p>

              {birthdayConfig.introduction.jumpscareEnabled && (
                <p className={styles.notice}>
                  <strong>Before you begin:</strong> this experience includes a
                  surprise video with sound.
                </p>
              )}

              <button
                type="button"
                className={styles.primaryButton}
                onClick={onStart}
              >
                Start Experience
              </button>
            </div>

            <div className={styles.introAside} aria-hidden="true">
              <span className={styles.asideIndex}>
                {birthdayConfig.recipient.age}
              </span>
              <span className={styles.asideCaption}>a new chapter</span>
            </div>
          </div>
        </section>
      );
    }

    case "fake-loading": {
      return (
        <section
          className={viewClass(styles.loadingView)}
          aria-labelledby="loading-title"
        >
          <div className={styles.loadingCard}>
            <div className={styles.progressTrack} aria-hidden="true">
              <span />
            </div>

            <p className={styles.eyebrow}>Getting Ready</p>

            <h1 id="loading-title">Loading your surprise…</h1>

            <p role="status" aria-live="polite">
              Just a moment.
            </p>
          </div>
        </section>
      );
    }

    case "jumpscare": {
      return (
        <section
          className={viewClass(styles.jumpscareView)}
          aria-labelledby="jumpscare-title"
        >
          <h1 id="jumpscare-title" className={styles.srOnly}>
            Surprise video
          </h1>

          <div className={styles.jumpscareControls}>
            <div className={styles.controlMeta}>
              <span className={styles.statusDot} aria-hidden="true" />

              <div className={styles.statusCopy}>
                <span className={styles.controlLabel} aria-hidden="true">
                  VIDEO STATUS
                </span>

                <p
                  className={styles.jumpscareStatus}
                  role="status"
                  aria-live="polite"
                >
                  <span className={styles.srOnly}>Video status: </span>
                  {formatPlaybackStatus(jumpscareStatus)}
                </p>

                {jumpscareStatus === "blocked" && (
                  <p className={styles.blockedPanel}>
                    Autoplay blocked. Tap Retry Video to play with sound.
                  </p>
                )}
              </div>
            </div>

            <div className={styles.jumpscareActions}>
              {jumpscareStatus === "blocked" && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={onRetryJumpscare}
                >
                  Retry Video
                </button>
              )}

              {birthdayConfig.introduction.allowSkip && (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={onSkipJumpscare}
                >
                  Skip Surprise
                </button>
              )}

              {!birthdayConfig.introduction.allowSkip &&
                jumpscareStatus === "blocked" && (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={onContinueWithoutJumpscare}
                  >
                    Continue Without Video
                  </button>
                )}
            </div>
          </div>
        </section>
      );
    }

    case "system-reboot": {
      return (
        <section
          className={viewClass(styles.rebootView)}
          aria-labelledby="reboot-title"
        >
          <div className={styles.transitionCard}>
            <span className={styles.rebootMark} aria-hidden="true" />

            <p className={styles.eyebrow}>System Transition</p>

            <h1 id="reboot-title">Preparing the celebration…</h1>

            <p role="status" aria-live="polite">
              {describePreparationStage(preparationStage)}
            </p>
          </div>
        </section>
      );
    }

    case "birthday-reveal": {
      return (
        <section
          className={viewClass(styles.birthdayView)}
          aria-labelledby="birthday-title"
        >
          <BirthdayGreetingSection onContinue={onContinueToIdentity} />
        </section>
      );
    }

    case "player-identity": {
      return (
        <section
          className={viewClass(styles.identityView)}
          aria-labelledby="player-title"
        >
          <PlayerIdentitySection onContinue={onContinueFromIdentity} />
        </section>
      );
    }

    case "creator-showcase": {
      return (
        <section
          className={viewClass(showcaseStyles.showcaseView)}
          aria-labelledby="creator-showcase-title"
        >
          <CreatorShowcaseView
            creator={birthdayConfig.recipient.creator}
            snapshot={creatorChannelSnapshot}
            onContinueToCelebration={onContinueToCelebration}
          />
        </section>
      );
    }

    case "celebration": {
      return (
        <section
          className={viewClass(styles.celebrationView)}
          aria-labelledby="celebration-title"
        >
          <FinalCelebrationSection
            onExploreFullExperience={onExploreFullExperience}
            showSceneFallback={showSceneFallback}
          />
        </section>
      );
    }

    default: {
      return null;
    }
  }
}
