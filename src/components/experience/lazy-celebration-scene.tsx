"use client";

import dynamic from "next/dynamic";

export type CelebrationPreparationStage =
  | "loading-module"
  | "creating-context"
  | "preparing-scene"
  | "compiling-shaders"
  | "rendering-first-frame"
  | "ready"
  | "fallback"
  | "error";

export type CelebrationSceneProps = {
  animationEnabled?: boolean;
  onStageChange?: (stage: CelebrationPreparationStage) => void;
  onReady?: () => void;
  onFallback?: () => void;
  onContextLost?: () => void;
};

type CelebrationSceneModule = typeof import("./celebration-scene");

let celebrationSceneModulePromise: Promise<CelebrationSceneModule> | null =
  null;

function loadCelebrationSceneModule(): Promise<CelebrationSceneModule> {
  celebrationSceneModulePromise ??= import("./celebration-scene");
  return celebrationSceneModulePromise;
}

export function preloadCelebrationScene(): Promise<void> {
  return loadCelebrationSceneModule().then(() => undefined);
}

export const LazyCelebrationScene = dynamic<CelebrationSceneProps>(
  () =>
    loadCelebrationSceneModule().then(
      (module) => module.CelebrationScene,
    ),
  { ssr: false },
);
