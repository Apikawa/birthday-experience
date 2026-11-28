import Image from "next/image";
import type { PointerEvent as ReactPointerEvent } from "react";

import { birthdayConfig } from "@/config/birthday.config";
import { publicAssetPath } from "@/config/paths";
import { creatorChannelSnapshot } from "@/data/creator-channel.generated";
import type { ExperienceState } from "@/types/experience";
import type { MediaPlaybackStatus } from "@/types/media";

import { CreatorShowcaseView } from "./creator-showcase-view";
import showcaseStyles from "./creator-showcase-view.module.css";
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

              <p className={styles.status} role="status" aria-live="polite">
                Video status: {formatPlaybackStatus(jumpscareStatus)}
              </p>
            </div>

            {jumpscareStatus === "blocked" && (
              <div className={styles.blockedPanel}>
                <p>
                  Your browser blocked autoplay. Click the button below to play
                  the video with sound.
                </p>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={onRetryJumpscare}
                >
                  Retry Video
                </button>
              </div>
            )}

            <div className={styles.jumpscareActions}>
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

            <div className={styles.rebootBar} aria-hidden="true">
              <span />
            </div>

            <p role="status" aria-live="polite">
              Almost there.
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
          <div className={styles.birthdayComposition}>
            <div className={styles.revealHeading}>
              <p className={styles.eyebrow}>
                {birthdayConfig.content.subtitle}
              </p>

              <h1 id="birthday-title" className={styles.displayTitle}>
                {birthdayConfig.content.greeting}
              </h1>

              <p className={styles.birthdayMessage}>
                {birthdayConfig.content.message}
              </p>
            </div>

            <div className={styles.revealFooter}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={onContinueToIdentity}
              >
                Continue
              </button>
            </div>
          </div>
        </section>
      );
    }

    case "player-identity": {
      const { recipient } = birthdayConfig;

      const handleCardPointerMove = (
        event: ReactPointerEvent<HTMLElement>,
      ) => {
        if (
          event.pointerType !== "mouse" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          return;
        }

        const rect = event.currentTarget.getBoundingClientRect();

        if (rect.width === 0 || rect.height === 0) {
          return;
        }

        const offsetX = (event.clientX - rect.left) / rect.width - 0.5;
        const offsetY = (event.clientY - rect.top) / rect.height - 0.5;

        event.currentTarget.style.setProperty(
          "--tilt-x",
          `${(-offsetY * 3.5).toFixed(2)}deg`,
        );
        event.currentTarget.style.setProperty(
          "--tilt-y",
          `${(offsetX * 4.5).toFixed(2)}deg`,
        );
      };

      const resetCardTilt = (event: ReactPointerEvent<HTMLElement>) => {
        event.currentTarget.style.setProperty("--tilt-x", "0deg");
        event.currentTarget.style.setProperty("--tilt-y", "0deg");
      };

      return (
        <section
          className={viewClass(styles.identityView)}
          aria-labelledby="player-title"
        >
          <article
            className={styles.playerCard}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={resetCardTilt}
            onPointerCancel={resetCardTilt}
          >
            <header className={styles.profileHeader}>
              <div className={styles.portraitSlot}>
                <Image
                  src={publicAssetPath(
                    birthdayConfig.assets.portraitSrc,
                  )}
                  alt={`Portrait of ${recipient.displayName}`}
                  fill
                  sizes="(max-width: 600px) 96px, 112px"
                  unoptimized
                  className={styles.portraitImage}
                />
              </div>

              <div className={styles.profileHeading}>
                <p className={styles.cardLabel}>Birthday Profile</p>

                <h1 id="player-title">{recipient.displayName}</h1>
              </div>
            </header>

            <dl className={styles.cardStats}>
              <div>
                <dt>Age</dt>
                <dd>{recipient.age}</dd>
              </div>

              <div>
                <dt>Occupation</dt>
                <dd>{recipient.occupation}</dd>
              </div>

              <div>
                <dt>School</dt>
                <dd>{recipient.schoolName}</dd>
              </div>
            </dl>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={onContinueFromIdentity}
            >
              View Channel
            </button>
          </article>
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
          <div className={styles.celebrationComposition}>
            <p className={styles.eyebrow}>Celebration Unlocked</p>

            <h1 id="celebration-title" className={styles.displayTitle}>
              {birthdayConfig.celebration.trophyTitle}
            </h1>

            <div className={styles.levelFeature}>
              <span className={styles.levelLabel}>Next Level</span>

              <span className={styles.levelNumber}>
                {birthdayConfig.celebration.nextLevel}
              </span>
            </div>

            <p className={styles.birthdayMessage}>
              {birthdayConfig.content.greeting}{" "}
              {birthdayConfig.recipient.displayName}!
            </p>
          </div>
        </section>
      );
    }

    default: {
      return null;
    }
  }
}
