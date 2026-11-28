import type { PointerEvent as ReactPointerEvent } from "react";

import {
  formatCreatorMetric,
  resolveCreatorImageUrl,
} from "@/lib/creator-showcase";
import type {
  CreatorChannelSnapshot,
  CreatorIdentityConfig,
} from "@/types/creator";

import styles from "./creator-showcase-view.module.css";

const MAX_TILT_DEGREES = 4.5;

type CreatorShowcaseViewProps = {
  creator?: CreatorIdentityConfig;
  snapshot: CreatorChannelSnapshot;
  onContinueToCelebration: () => void;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatHandle(handle: string): string {
  const trimmedHandle = handle.trim();

  return trimmedHandle.startsWith("@")
    ? trimmedHandle
    : `@${trimmedHandle}`;
}

function canUsePointerTilt(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !window.matchMedia("(hover: none), (pointer: coarse)").matches
  );
}

export function CreatorShowcaseView({
  creator,
  snapshot,
  onContinueToCelebration,
}: CreatorShowcaseViewProps) {
  const displayName =
    snapshot.displayName?.trim() || "Nama channel belum tersedia";
  const handle = (snapshot.handle ?? creator?.handle)?.trim();
  const platform = creator?.platform ?? "YouTube";
  const profileImageUrl = resolveCreatorImageUrl(
    snapshot.profileImageUrl,
  );
  const avatarLabel = profileImageUrl
    ? `Foto profil ${displayName}`
    : "Foto profil channel belum tersedia";

  const handlePanelPointerMove = (
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    if (event.pointerType !== "mouse" || !canUsePointerTilt()) {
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
      `${clamp(-offsetY * MAX_TILT_DEGREES, -MAX_TILT_DEGREES, MAX_TILT_DEGREES).toFixed(2)}deg`,
    );
    event.currentTarget.style.setProperty(
      "--tilt-y",
      `${clamp(offsetX * MAX_TILT_DEGREES, -MAX_TILT_DEGREES, MAX_TILT_DEGREES).toFixed(2)}deg`,
    );
  };

  const resetPanelTilt = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <div className={styles.content}>
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.ambientLeft} />
        <span className={styles.ambientRight} />
      </div>

      <article
        className={styles.panel}
        onPointerMove={handlePanelPointerMove}
        onPointerLeave={resetPanelTilt}
        onPointerCancel={resetPanelTilt}
        aria-labelledby="creator-showcase-title"
      >
        <div className={styles.topline}>
          <p className={styles.eyebrow}>Creator Showcase</p>
          <p className={styles.platformBadge}>{platform}</p>
        </div>

        <header className={styles.identity}>
          {profileImageUrl ? (
            // Remote channel images must stay external; do not optimize them.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={styles.avatar}
              src={profileImageUrl}
              alt={avatarLabel}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div
              className={styles.avatarPlaceholder}
              role="img"
              aria-label={avatarLabel}
            >
              <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <circle
                  cx="32"
                  cy="23"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M13 53c2.6-10.5 9.5-15.5 19-15.5S48.4 42.5 51 53"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          )}

          <div className={styles.identityText}>
            <h1 id="creator-showcase-title" className={styles.channelName}>
              {displayName}
            </h1>

            {handle && (
              <p className={styles.handle}>{formatHandle(handle)}</p>
            )}
          </div>
        </header>

        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Subscriber</dt>
            <dd>{formatCreatorMetric(snapshot.subscribers)}</dd>
          </div>

          <div className={styles.stat}>
            <dt>Total penayangan</dt>
            <dd>{formatCreatorMetric(snapshot.totalViews)}</dd>
          </div>

          <div className={styles.stat}>
            <dt>Video publik</dt>
            <dd>{formatCreatorMetric(snapshot.videoCount)}</dd>
          </div>
        </dl>

        <div className={styles.actionRow}>
          <button
            type="button"
            className={styles.continueButton}
            onClick={onContinueToCelebration}
          >
            Lihat perayaan
          </button>
        </div>
      </article>
    </div>
  );
}
