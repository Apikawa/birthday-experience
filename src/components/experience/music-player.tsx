"use client";

import type { ExperienceState } from "@/types/experience";
import type { MusicTrack } from "@/types/birthday";
import type { MediaPlaybackStatus } from "@/types/media";

import styles from "./music-player.module.css";

type MusicPlayerProps = {
  tracks: MusicTrack[];
  activeTrackIndex: number;
  status: MediaPlaybackStatus;
  muted: boolean;
  volume: number;
  onPrevious: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: (muted: boolean) => void;
};

function formatPlaybackStatus(status: MediaPlaybackStatus): string {
  const labels: Record<MediaPlaybackStatus, string> = {
    idle: "Belum diputar",
    loading: "Memuat",
    playing: "Diputar",
    blocked: "Diblokir — ketuk Putar",
    paused: "Dijeda",
    ended: "Selesai",
    error: "File tidak tersedia",
  };

  return labels[status];
}

export function isMusicPlayerVisible(state: ExperienceState): boolean {
  return (
    state !== "idle" &&
    state !== "fake-loading" &&
    state !== "jumpscare" &&
    state !== "system-reboot"
  );
}

function PreviousIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 5v14" strokeLinecap="round" />
      <path d="M18 6 9 12l9 6V6Z" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M8 5.5v13l11-6.5L8 5.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M7 5h4v14H7z" />
      <path d="M13 5h4v14h-4z" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M18 5v14" strokeLinecap="round" />
      <path d="m6 6 9 6-9 6V6Z" strokeLinejoin="round" />
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M5 9v6h4l5 4V5L9 9H5Z" strokeLinejoin="round" />
      <path d="M17 9.5a3.5 3.5 0 0 1 0 5" strokeLinecap="round" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M5 9v6h4l5 4V5L9 9H5Z" strokeLinejoin="round" />
      <path d="m17 9 4 6m0-6-4 6" strokeLinecap="round" />
    </svg>
  );
}

export function MusicPlayer({
  tracks,
  activeTrackIndex,
  status,
  muted,
  volume,
  onPrevious,
  onPlayPause,
  onNext,
  onVolumeChange,
  onToggleMute,
}: MusicPlayerProps) {
  const activeTrack = tracks[activeTrackIndex];
  const isPlaying = status === "playing";
  const playLabel = isPlaying ? "Jeda musik" : "Putar musik";
  const hasMultipleTracks = tracks.length > 1;

  return (
    <section className={styles.dock} aria-label="Pemutar musik latar">
      <div className={styles.trackInfo}>
        <span className={styles.dockLabel}>Musik latar</span>

        <span className={styles.trackTitle} title={activeTrack?.title}>
          {activeTrack?.title ?? "Tidak ada trek"}
        </span>

        <p className={styles.status} role="status" aria-live="polite">
          {formatPlaybackStatus(status)}
        </p>
      </div>

      <div className={styles.transport}>
        <button
          type="button"
          className={styles.iconButton}
          onClick={onPrevious}
          disabled={!hasMultipleTracks}
          aria-label="Trek sebelumnya"
        >
          <PreviousIcon />
        </button>

        <button
          type="button"
          className={styles.playButton}
          onClick={onPlayPause}
          aria-label={playLabel}
          title={playLabel}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        <button
          type="button"
          className={styles.iconButton}
          onClick={onNext}
          disabled={!hasMultipleTracks}
          aria-label="Trek berikutnya"
        >
          <NextIcon />
        </button>
      </div>

      <div className={styles.volumeGroup}>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => onToggleMute(!muted)}
          aria-label={muted ? "Nyalakan suara" : "Matikan suara"}
          aria-pressed={muted}
        >
          {muted ? <MutedIcon /> : <VolumeIcon />}
        </button>

        <input
          className={styles.volumeSlider}
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(event) => {
            const nextVolume = Number(event.target.value);

            onVolumeChange(nextVolume);

            if (muted && nextVolume > 0) {
              onToggleMute(false);
            }
          }}
          aria-label="Volume musik"
        />
      </div>
    </section>
  );
}
