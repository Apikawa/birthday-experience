"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { publicAssetPath } from "@/config/paths";
import type { MusicTrack } from "@/types/birthday";
import type { MediaPlaybackStatus } from "@/types/media";

type PlaybackFailureStatus = "blocked" | "error";

const DEFAULT_MUSIC_VOLUME = 0.35;

function getPlaybackFailureStatus(
  error: unknown,
): PlaybackFailureStatus {
  if (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "NotAllowedError"
  ) {
    return "blocked";
  }

  return "error";
}

function normalizeTrackIndex(index: number, length: number): number {
  if (length === 0) {
    return 0;
  }

  return ((index % length) + length) % length;
}

export function useExperienceMedia(playlist: MusicTrack[]) {
  const jumpscareVideoRef = useRef<HTMLVideoElement>(null);
  const birthdayAudioRef = useRef<HTMLAudioElement>(null);

  const jumpscareGenerationRef = useRef(0);
  const birthdayMusicGenerationRef = useRef(0);

  const [jumpscareStatus, setJumpscareStatus] =
    useState<MediaPlaybackStatus>("idle");

  const [birthdayMusicStatus, setBirthdayMusicStatus] =
    useState<MediaPlaybackStatus>("idle");
  const birthdayMusicStatusRef = useRef<MediaPlaybackStatus>("idle");

  const [birthdayMusicMuted, setBirthdayMusicMutedState] =
    useState(false);
  const birthdayMusicMutedRef = useRef(false);

  const [musicVolume, setMusicVolumeState] =
    useState(DEFAULT_MUSIC_VOLUME);
  const musicVolumeRef = useRef(DEFAULT_MUSIC_VOLUME);

  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const activeTrackIndexRef = useRef(0);
  const loadedTrackSrcRef = useRef<string | null>(null);

  const updateMusicStatus = useCallback(
    (status: MediaPlaybackStatus) => {
      birthdayMusicStatusRef.current = status;
      setBirthdayMusicStatus(status);
    },
    [],
  );

  // Jumpscare video playback
  const playJumpscare = useCallback(async () => {
    const playbackGeneration = ++jumpscareGenerationRef.current;
    const video = jumpscareVideoRef.current;

    if (!video) {
      setJumpscareStatus("error");
      return "error" as const;
    }

    setJumpscareStatus("loading");

    try {
      await video.play();

      if (playbackGeneration !== jumpscareGenerationRef.current) {
        return "idle" as const;
      }

      setJumpscareStatus("playing");
      return "playing" as const;
    } catch (error) {
      if (playbackGeneration !== jumpscareGenerationRef.current) {
        return "idle" as const;
      }

      const status = getPlaybackFailureStatus(error);

      setJumpscareStatus(status);
      return status;
    }
  }, []);

  const stopJumpscare = useCallback(() => {
    jumpscareGenerationRef.current += 1;

    const video = jumpscareVideoRef.current;

    if (video) {
      video.pause();

      try {
        video.currentTime = 0;
      } catch {
        // The media may not have loaded enough to seek.
      }
    }

    setJumpscareStatus("idle");
  }, []);

  const markJumpscareEnded = useCallback(() => {
    jumpscareGenerationRef.current += 1;
    setJumpscareStatus("ended");
  }, []);

  const markJumpscareError = useCallback(() => {
    jumpscareGenerationRef.current += 1;
    setJumpscareStatus("error");
  }, []);

  // Birthday background music playback
  const playBirthdayMusic = useCallback(async () => {
    const playbackGeneration = ++birthdayMusicGenerationRef.current;
    const audio = birthdayAudioRef.current;
    const activeTrack = playlist[activeTrackIndexRef.current];

    if (!audio || !activeTrack) {
      updateMusicStatus("error");
      return "error" as const;
    }

    const trackSrc = publicAssetPath(activeTrack.src);

    if (loadedTrackSrcRef.current !== trackSrc) {
      audio.src = trackSrc;
      audio.load();
      loadedTrackSrcRef.current = trackSrc;
    }

    audio.volume = musicVolumeRef.current;
    audio.muted = birthdayMusicMutedRef.current;

    updateMusicStatus("loading");

    try {
      await audio.play();

      if (playbackGeneration !== birthdayMusicGenerationRef.current) {
        return "idle" as const;
      }

      updateMusicStatus("playing");
      return "playing" as const;
    } catch (error) {
      if (playbackGeneration !== birthdayMusicGenerationRef.current) {
        return "idle" as const;
      }

      const status = getPlaybackFailureStatus(error);

      updateMusicStatus(status);
      return status;
    }
  }, [playlist, updateMusicStatus]);

  const pauseBirthdayMusic = useCallback(() => {
    birthdayMusicGenerationRef.current += 1;

    birthdayAudioRef.current?.pause();
    updateMusicStatus("paused");
  }, [updateMusicStatus]);

  const toggleBirthdayMusic = useCallback(() => {
    const currentStatus = birthdayMusicStatusRef.current;

    // Only a confirmed playing state may be paused. Loading must stay
    // playable so a user gesture can retry a blocked autoplay attempt.
    if (currentStatus === "playing") {
      pauseBirthdayMusic();
      return;
    }

    void playBirthdayMusic();
  }, [pauseBirthdayMusic, playBirthdayMusic]);

  const markBirthdayMusicError = useCallback(() => {
    birthdayMusicGenerationRef.current += 1;
    updateMusicStatus("error");
  }, [updateMusicStatus]);

  const markBirthdayMusicEnded = useCallback(() => {
    birthdayMusicGenerationRef.current += 1;
    updateMusicStatus("ended");
  }, [updateMusicStatus]);

  const selectTrack = useCallback(
    (index: number) => {
      if (playlist.length === 0) {
        return;
      }

      const normalizedIndex = normalizeTrackIndex(index, playlist.length);

      if (normalizedIndex === activeTrackIndexRef.current) {
        return;
      }

      const audio = birthdayAudioRef.current;
      const currentStatus = birthdayMusicStatusRef.current;
      const wasPlaying =
        currentStatus === "playing" ||
        currentStatus === "loading" ||
        Boolean(audio && !audio.paused);

      birthdayMusicGenerationRef.current += 1;
      activeTrackIndexRef.current = normalizedIndex;
      setActiveTrackIndex(normalizedIndex);

      const nextTrack = playlist[normalizedIndex];

      if (audio && nextTrack) {
        const trackSrc = publicAssetPath(nextTrack.src);

        audio.src = trackSrc;
        audio.load();
        loadedTrackSrcRef.current = trackSrc;
      }

      if (wasPlaying) {
        void playBirthdayMusic();
        return;
      }

      if (
        currentStatus === "error" ||
        currentStatus === "blocked" ||
        currentStatus === "ended"
      ) {
        updateMusicStatus("idle");
      }
    },
    [playBirthdayMusic, playlist, updateMusicStatus],
  );

  const nextTrack = useCallback(() => {
    selectTrack(activeTrackIndexRef.current + 1);
  }, [selectTrack]);

  const previousTrack = useCallback(() => {
    selectTrack(activeTrackIndexRef.current - 1);
  }, [selectTrack]);

  const setBirthdayMusicMuted = useCallback((muted: boolean) => {
    birthdayMusicMutedRef.current = muted;
    setBirthdayMusicMutedState(muted);

    const audio = birthdayAudioRef.current;

    if (audio) {
      audio.muted = muted;
    }
  }, []);

  const setMusicVolume = useCallback((volume: number) => {
    const normalizedVolume = Math.min(1, Math.max(0, volume));

    musicVolumeRef.current = normalizedVolume;
    setMusicVolumeState(normalizedVolume);

    const audio = birthdayAudioRef.current;

    if (audio) {
      audio.volume = normalizedVolume;
    }
  }, []);

  // Stop media when the controller is unmounted.
  useEffect(() => {
    const video = jumpscareVideoRef.current;
    const audio = birthdayAudioRef.current;

    return () => {
      jumpscareGenerationRef.current += 1;
      birthdayMusicGenerationRef.current += 1;

      video?.pause();
      audio?.pause();
    };
  }, []);

  return {
    jumpscareVideoRef,
    birthdayAudioRef,

    jumpscareStatus,
    birthdayMusicStatus,
    birthdayMusicMuted,
    musicVolume,

    playlist,
    activeTrackIndex,

    playJumpscare,
    stopJumpscare,
    markJumpscareEnded,
    markJumpscareError,

    playBirthdayMusic,
    pauseBirthdayMusic,
    toggleBirthdayMusic,
    markBirthdayMusicError,
    markBirthdayMusicEnded,
    setBirthdayMusicMuted,
    setMusicVolume,
    nextTrack,
    previousTrack,
  };
}
