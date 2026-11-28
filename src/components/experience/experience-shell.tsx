"use client";

import { useCallback } from "react";

import { useExperienceController } from "@/hooks/use-experience-controller";

import { ExperienceMedia } from "./experience-media";
import { ExperienceView } from "./experience-view";
import {
  isMusicPlayerVisible,
  MusicPlayer,
} from "./music-player";
import styles from "./experience-shell.module.css";

export function ExperienceShell() {
  const controller = useExperienceController();

  const {
    state,
    jumpscareVideoRef,
    birthdayAudioRef,
    jumpscareStatus,
    birthdayMusicStatus,
    birthdayMusicMuted,
    musicVolume,
    playlist,
    activeTrackIndex,
    completeJumpscare,
    handleJumpscareVideoError,
    skipJumpscare,
    continueWithoutJumpscare,
    handleBirthdayMusicError,
    startExperience,
    playJumpscare,
    toggleBirthdayMusic,
    previousTrack,
    nextTrack,
    setBirthdayMusicMuted,
    setMusicVolume,
    markBirthdayMusicEnded,
    continueToIdentity,
    continueFromIdentity,
    continueToCelebration,
  } = controller;

  const retryJumpscare = useCallback(() => {
    void playJumpscare().then((status) => {
      if (status === "error") {
        handleJumpscareVideoError();
      }
    });
  }, [handleJumpscareVideoError, playJumpscare]);

  return (
    <div className={styles.shell}>
      <ExperienceMedia
        state={state}
        playlist={playlist}
        activeTrackIndex={activeTrackIndex}
        jumpscareVideoRef={jumpscareVideoRef}
        birthdayAudioRef={birthdayAudioRef}
        onJumpscareEnded={completeJumpscare}
        onJumpscareError={handleJumpscareVideoError}
        onBirthdayMusicError={handleBirthdayMusicError}
        onBirthdayMusicEnded={markBirthdayMusicEnded}
      />

      <ExperienceView
        state={state}
        jumpscareStatus={jumpscareStatus}
        onStart={startExperience}
        onRetryJumpscare={retryJumpscare}
        onSkipJumpscare={skipJumpscare}
        onContinueWithoutJumpscare={continueWithoutJumpscare}
        onContinueToIdentity={continueToIdentity}
        onContinueFromIdentity={continueFromIdentity}
        onContinueToCelebration={continueToCelebration}
      />

      {isMusicPlayerVisible(state) && (
        <MusicPlayer
          tracks={playlist}
          activeTrackIndex={activeTrackIndex}
          status={birthdayMusicStatus}
          muted={birthdayMusicMuted}
          volume={musicVolume}
          onPrevious={previousTrack}
          onPlayPause={toggleBirthdayMusic}
          onNext={nextTrack}
          onVolumeChange={setMusicVolume}
          onToggleMute={setBirthdayMusicMuted}
        />
      )}
    </div>
  );
}
