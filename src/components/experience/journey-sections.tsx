"use client";

import Image from "next/image";
import type {
  ElementType,
  PointerEvent as ReactPointerEvent,
} from "react";

import { birthdayConfig } from "@/config/birthday.config";
import { publicAssetPath } from "@/config/paths";

import { CelebrationFallback } from "./celebration-fallback";
import styles from "./experience-shell.module.css";

export type JourneyHeadingLevel = "h1" | "h2" | "h3";

type HeadingProps = {
  headingLevel?: JourneyHeadingLevel;
  headingId?: string;
};

type ContinuableSectionProps = HeadingProps & {
  onContinue?: () => void;
  continueLabel?: string;
};

type FinalCelebrationSectionProps = HeadingProps & {
  onExploreFullExperience?: () => void;
  exploreLabel?: string;
  showSceneFallback?: boolean;
};

export function BirthdayGreetingSection({
  headingLevel = "h1",
  headingId = "birthday-title",
  onContinue,
  continueLabel = "Continue",
}: ContinuableSectionProps) {
  const Heading: ElementType = headingLevel;

  return (
    <div className={styles.birthdayComposition}>
      <div className={styles.revealHeading}>
        <p className={styles.eyebrow}>
          {birthdayConfig.content.subtitle}
        </p>

        <Heading id={headingId} className={styles.displayTitle}>
          {birthdayConfig.content.greeting}
        </Heading>

        <p className={styles.birthdayMessage}>
          {birthdayConfig.content.message}
        </p>
      </div>

      {onContinue ? (
        <div className={styles.revealFooter}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={onContinue}
          >
            {continueLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function PlayerIdentitySection({
  headingLevel = "h1",
  headingId = "player-title",
  onContinue,
  continueLabel = "View Channel",
}: ContinuableSectionProps) {
  const Heading: ElementType = headingLevel;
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
    <article
      className={styles.playerCard}
      onPointerMove={handleCardPointerMove}
      onPointerLeave={resetCardTilt}
      onPointerCancel={resetCardTilt}
    >
      <header className={styles.profileHeader}>
        <div className={styles.portraitSlot}>
          <Image
            src={publicAssetPath(birthdayConfig.assets.portraitSrc)}
            alt={`Portrait of ${recipient.displayName}`}
            fill
            sizes="(max-width: 600px) 96px, 112px"
            unoptimized
            className={styles.portraitImage}
          />
        </div>

        <div className={styles.profileHeading}>
          <p className={styles.cardLabel}>Birthday Profile</p>

          <Heading id={headingId}>{recipient.displayName}</Heading>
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

      {onContinue ? (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={onContinue}
        >
          {continueLabel}
        </button>
      ) : null}
    </article>
  );
}

export function FinalCelebrationSection({
  headingLevel = "h1",
  headingId = "celebration-title",
  onExploreFullExperience,
  exploreLabel = "Explore Full Experience",
  showSceneFallback = false,
}: FinalCelebrationSectionProps) {
  const Heading: ElementType = headingLevel;
  const { recipient, content, celebration } = birthdayConfig;

  return (
    <div className={styles.celebrationComposition}>
      <div className={styles.celebrationTrophyColumn}>
        <div
          className={styles.celebrationScenePanel}
          aria-hidden="true"
          data-celebration-scene-target=""
        >
          {showSceneFallback ? <CelebrationFallback /> : null}
        </div>

        {onExploreFullExperience ? (
          <div className={styles.celebrationAction}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={onExploreFullExperience}
            >
              {exploreLabel}
            </button>
          </div>
        ) : null}
      </div>

      <div className={styles.celebrationCopy}>
        <p className={styles.eyebrow}>Celebration Unlocked</p>

        <Heading id={headingId} className={styles.displayTitle}>
          {celebration.trophyTitle}
        </Heading>

        <div className={styles.levelFeature}>
          <span className={styles.levelLabel}>Next Level</span>

          <span className={styles.levelNumber}>
            {celebration.nextLevel}
          </span>
        </div>

        <p className={styles.birthdayMessage}>
          {content.greeting} {recipient.displayName}!
        </p>
      </div>
    </div>
  );
}
