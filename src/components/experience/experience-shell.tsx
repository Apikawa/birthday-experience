"use client";

import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { experienceTiming } from "@/config/experience.config";
import { useExperienceController } from "@/hooks/use-experience-controller";

import { ExperienceMedia } from "./experience-media";
import { ExperienceView } from "./experience-view";
import { FullJourneyView } from "./full-journey-view";
import {
  LazyCelebrationScene,
  preloadCelebrationScene,
  type CelebrationPreparationStage,
} from "./lazy-celebration-scene";
import {
  isMusicPlayerVisible,
  MusicPlayer,
} from "./music-player";
import styles from "./experience-shell.module.css";

type PresentationMode = "ending" | "journey";

type SceneHostRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type SceneErrorBoundaryProps = {
  children: ReactNode;
  onError: () => void;
};

type SceneErrorBoundaryState = {
  failed: boolean;
};

const SCENE_TARGET_SELECTOR = "[data-celebration-scene-target]";

const PARKED_SCENE_HOST: SceneHostRect = {
  left: -10000,
  top: 0,
  width: 520,
  height: 360,
};

function getLayoutRectWithinShell(
  target: HTMLElement,
  shell: HTMLElement,
): SceneHostRect | null {
  let left = 0;
  let top = 0;
  let node: HTMLElement | null = target;

  while (node && node !== shell) {
    left += node.offsetLeft;
    top += node.offsetTop;

    const parent = node.offsetParent;

    if (!parent) {
      return null;
    }

    node = parent as HTMLElement;
  }

  if (node !== shell) {
    return null;
  }

  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(target.offsetWidth),
    height: Math.round(target.offsetHeight),
  };
}

class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ExperienceShell() {
  const controller = useExperienceController();
  const [presentationMode, setPresentationMode] =
    useState<PresentationMode>("ending");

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
    completeSystemReboot,
  } = controller;

  const shellRef = useRef<HTMLDivElement | null>(null);
  const preparationStartedRef = useRef(false);
  const rebootCompletionRef = useRef(false);

  const [sceneMounted, setSceneMounted] = useState(false);
  const [preparationStage, setPreparationStage] =
    useState<CelebrationPreparationStage>("loading-module");
  const [targetVisible, setTargetVisible] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [sceneHostRect, setSceneHostRect] =
    useState<SceneHostRect>(PARKED_SCENE_HOST);

  const sceneFailed =
    preparationStage === "fallback" || preparationStage === "error";
  const hostMeasured = sceneHostRect.left !== PARKED_SCENE_HOST.left;
  const hostVisible =
    sceneMounted &&
    hostMeasured &&
    preparationStage === "ready" &&
    !sceneFailed &&
    targetVisible;
  const sceneAnimationEnabled =
    hostVisible && documentVisible && !sceneFailed;

  const sceneHostStyle: CSSProperties = {
    left: `${sceneHostRect.left}px`,
    top: `${sceneHostRect.top}px`,
    width: `${sceneHostRect.width}px`,
    height: `${sceneHostRect.height}px`,
  };

  const handleStageChange = useCallback(
    (stage: CelebrationPreparationStage) => {
      setPreparationStage((current) => {
        if (current === "fallback" || current === "error") {
          return current;
        }

        if (
          current === "ready" &&
          stage !== "error" &&
          stage !== "fallback"
        ) {
          return current;
        }

        return current === stage ? current : stage;
      });
    },
    [],
  );

  const completeRebootOnce = useCallback(() => {
    if (rebootCompletionRef.current) {
      return;
    }

    rebootCompletionRef.current = true;
    completeSystemReboot();
  }, [completeSystemReboot]);

  const handleSceneReady = useCallback(() => {
    setPreparationStage((current) =>
      current === "fallback" || current === "error" ? current : "ready",
    );
    completeRebootOnce();
  }, [completeRebootOnce]);

  const handleSceneFallback = useCallback(() => {
    setPreparationStage("fallback");
  }, []);

  const handleSceneError = useCallback(() => {
    setPreparationStage("error");
  }, []);

  const openJourney = useCallback(() => {
    if (state === "celebration") {
      setPresentationMode("journey");
    }
  }, [state]);

  const returnToEnding = useCallback(() => {
    setPresentationMode("ending");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [presentationMode]);

  useEffect(() => {
    if (state !== "system-reboot" || preparationStartedRef.current) {
      return;
    }

    preparationStartedRef.current = true;
    rebootCompletionRef.current = false;
    setSceneMounted(true);
    setPreparationStage("loading-module");

    let cancelled = false;

    const timeout = window.setTimeout(() => {
      if (cancelled) {
        return;
      }

      setPreparationStage("fallback");
      completeRebootOnce();
    }, experienceTiming.systemRebootMaxWaitMs);

    void preloadCelebrationScene()
      .then(() => {
        if (!cancelled) {
          handleStageChange("creating-context");
        }
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setPreparationStage("fallback");
        completeRebootOnce();
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [completeRebootOnce, handleStageChange, state]);

  useEffect(() => {
    if (state !== "system-reboot") {
      return;
    }

    if (
      preparationStage === "ready" ||
      preparationStage === "fallback" ||
      preparationStage === "error"
    ) {
      completeRebootOnce();
    }
  }, [completeRebootOnce, preparationStage, state]);

  useLayoutEffect(() => {
    const shell = shellRef.current;

    if (!shell) {
      return;
    }

    let observer: ResizeObserver | null = null;
    let resizeFrame: number | null = null;
    let listeningToResize = false;

    const measureHost = () => {
      resizeFrame = null;

      const target = document.querySelector<HTMLElement>(
        SCENE_TARGET_SELECTOR,
      );

      if (!target || !shell.contains(target)) {
        setSceneHostRect(PARKED_SCENE_HOST);
        return;
      }

      const nextRect = getLayoutRectWithinShell(target, shell);

      if (!nextRect || nextRect.width <= 0 || nextRect.height <= 0) {
        setSceneHostRect(PARKED_SCENE_HOST);
        return;
      }

      setSceneHostRect((current) =>
        current.left === nextRect.left &&
        current.top === nextRect.top &&
        current.width === nextRect.width &&
        current.height === nextRect.height
          ? current
          : nextRect,
      );
    };

    const scheduleMeasure = () => {
      if (resizeFrame === null) {
        resizeFrame = window.requestAnimationFrame(measureHost);
      }
    };

    scheduleMeasure();

    const target = document.querySelector<HTMLElement>(SCENE_TARGET_SELECTOR);

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(scheduleMeasure);
      observer.observe(shell);

      if (target) {
        observer.observe(target);
      }
    } else {
      window.addEventListener("resize", scheduleMeasure);
      listeningToResize = true;
    }

    return () => {
      if (resizeFrame !== null) {
        window.cancelAnimationFrame(resizeFrame);
      }

      observer?.disconnect();

      if (listeningToResize) {
        window.removeEventListener("resize", scheduleMeasure);
      }
    };
  }, [presentationMode, sceneMounted, state]);

  useEffect(() => {
    const target = document.querySelector<HTMLElement>(SCENE_TARGET_SELECTOR);

    if (!target) {
      const frame = window.requestAnimationFrame(() => {
        setTargetVisible(false);
      });

      return () => {
        window.cancelAnimationFrame(frame);
      };
    }

    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => {
        setTargetVisible(true);
      });

      return () => {
        window.cancelAnimationFrame(frame);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setTargetVisible(
          entries.some((entry) => entry.isIntersecting),
        );
      },
      { rootMargin: "300px 0px", threshold: 0.01 },
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [presentationMode, sceneMounted, state]);

  useEffect(() => {
    const updateVisibility = () => {
      setDocumentVisible(document.visibilityState !== "hidden");
    };

    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);

    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  const retryJumpscare = useCallback(() => {
    void playJumpscare().then((status) => {
      if (status === "error") {
        handleJumpscareVideoError();
      }
    });
  }, [handleJumpscareVideoError, playJumpscare]);

  return (
    <div ref={shellRef} className={styles.shell}>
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

      <div
        className={`${styles.persistentSceneHost} ${
          hostVisible ? styles.persistentSceneHostVisible : ""
        }`}
        style={sceneHostStyle}
        aria-hidden="true"
      >
        {sceneMounted ? (
          <SceneErrorBoundary onError={handleSceneError}>
            <LazyCelebrationScene
              animationEnabled={sceneAnimationEnabled}
              onStageChange={handleStageChange}
              onReady={handleSceneReady}
              onFallback={handleSceneFallback}
              onContextLost={handleSceneError}
            />
          </SceneErrorBoundary>
        ) : null}
      </div>

      {presentationMode === "journey" && state === "celebration" ? (
        <FullJourneyView
          onReturn={returnToEnding}
          showSceneFallback={sceneFailed}
        />
      ) : (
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
          onExploreFullExperience={openJourney}
          preparationStage={preparationStage}
          showSceneFallback={sceneFailed}
        />
      )}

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
