"use client";

import { useCallback, useEffect, useState } from "react";

import { birthdayConfig } from "@/config/birthday.config";
import { experienceTiming } from "@/config/experience.config";
import { hasCreatorShowcase } from "@/lib/creator-showcase";
import { transitionExperience } from "@/lib/experience-machine";
import { useExperienceMedia } from "@/hooks/use-experience-media";

import type {
  ExperienceEvent,
  ExperienceState,
} from "@/types/experience";

const introduction = birthdayConfig.introduction;
const musicPlaylist = birthdayConfig.music.playlist;
const creatorShowcaseEnabled = hasCreatorShowcase(
  birthdayConfig.recipient.creator,
);

export function useExperienceController() {
  const [state, setState] = useState<ExperienceState>("idle");

  const media = useExperienceMedia(musicPlaylist);

  const {
    playJumpscare,
    stopJumpscare,
    playBirthdayMusic,
    markJumpscareEnded,
    markJumpscareError,
    markBirthdayMusicError,
  } = media;

  const dispatch = useCallback((event: ExperienceEvent) => {
    setState((currentState) =>
      transitionExperience(
        currentState,
        event,
        introduction,
        creatorShowcaseEnabled,
      ),
    );
  }, []);

  // Fake loading uses a fixed timer; system reboot is completed by the
  // shell once 3D preparation is ready or has definitively fallen back.
  useEffect(() => {
    if (state !== "fake-loading") {
      return;
    }

    const timer = setTimeout(() => {
      dispatch("LOADING_COMPLETED");
    }, experienceTiming.fakeLoadingDurationMs);

    return () => clearTimeout(timer);
  }, [state, dispatch]);

  // Automatically attempt jumpscare playback when its scene begins.
  useEffect(() => {
    if (state !== "jumpscare") {
      stopJumpscare();
      return;
    }

    let cancelled = false;

    void playJumpscare().then((status) => {
      // Blocked playback remains visible through jumpscareStatus so a future
      // UI can offer a direct user-gesture retry. Only real errors advance.
      if (!cancelled && status === "error") {
        dispatch("JUMPSCARE_FAILED");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [state, dispatch, playJumpscare, stopJumpscare]);

  // Start birthday music only when the birthday experience is revealed.
  // Later states keep the same persistent playback without restarting it.
  useEffect(() => {
    if (state === "birthday-reveal") {
      void playBirthdayMusic();
    }
  }, [state, playBirthdayMusic]);

  const startExperience = useCallback(() => {
    dispatch("START");
  }, [dispatch]);

  const completeJumpscare = useCallback(() => {
    if (state !== "jumpscare") {
      return;
    }

    markJumpscareEnded();
    dispatch("JUMPSCARE_COMPLETED");
  }, [dispatch, markJumpscareEnded, state]);

  const skipJumpscare = useCallback(() => {
    if (state !== "jumpscare" || !introduction.allowSkip) {
      return;
    }

    stopJumpscare();
    dispatch("SKIP_JUMPSCARE");
  }, [dispatch, state, stopJumpscare]);

  const continueWithoutJumpscare = useCallback(() => {
    if (state !== "jumpscare") {
      return;
    }

    stopJumpscare();
    dispatch("CONTINUE_WITHOUT_JUMPSCARE");
  }, [dispatch, state, stopJumpscare]);

  const handleJumpscareVideoError = useCallback(() => {
    if (state !== "jumpscare") {
      return;
    }

    markJumpscareError();
    dispatch("JUMPSCARE_FAILED");
  }, [dispatch, markJumpscareError, state]);

  // Audio errors must remain observable after leaving birthday-reveal because
  // the soundtrack continues through later states.
  const handleBirthdayMusicError = useCallback(() => {
    markBirthdayMusicError();
  }, [markBirthdayMusicError]);

  const continueToIdentity = useCallback(() => {
    dispatch("CONTINUE_TO_IDENTITY");
  }, [dispatch]);

  const continueFromIdentity = useCallback(() => {
    dispatch("CONTINUE_FROM_IDENTITY");
  }, [dispatch]);

  const continueToCelebration = useCallback(() => {
    if (state !== "creator-showcase") {
      return;
    }

    dispatch("CONTINUE_TO_CELEBRATION");
  }, [dispatch, state]);

  const completeSystemReboot = useCallback(() => {
    if (state !== "system-reboot") {
      return;
    }

    dispatch("REBOOT_COMPLETED");
  }, [dispatch, state]);

  return {
    state,

    startExperience,
    completeJumpscare,
    skipJumpscare,
    continueWithoutJumpscare,
    handleJumpscareVideoError,

    continueToIdentity,
    continueFromIdentity,
    continueToCelebration,
    completeSystemReboot,

    handleBirthdayMusicError,

    ...media,
  };
}
