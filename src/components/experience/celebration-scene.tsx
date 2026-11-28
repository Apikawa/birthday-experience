"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  LatheGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Group,
} from "three";

import { birthdayConfig } from "@/config/birthday.config";

import type { CelebrationSceneProps } from "./lazy-celebration-scene";
import styles from "./experience-shell.module.css";

type ConfettiPiece = {
  left: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  color: string;
};

const CONFETTI_PIECES: ConfettiPiece[] = [
  { left: 8, size: 5, delay: 0, duration: 8.4, drift: -18, spin: 220, color: "#7dd3fc" },
  { left: 16, size: 4, delay: 1.7, duration: 9.2, drift: 14, spin: -180, color: "#e0f2fe" },
  { left: 25, size: 6, delay: 0.9, duration: 10.1, drift: -10, spin: 260, color: "#ffffff" },
  { left: 34, size: 4, delay: 3.1, duration: 8.8, drift: 20, spin: -240, color: "#38bdf8" },
  { left: 43, size: 5, delay: 2.2, duration: 9.6, drift: -16, spin: 190, color: "#cbd5e1" },
  { left: 52, size: 4, delay: 0.4, duration: 8.1, drift: 12, spin: -210, color: "#e0f2fe" },
  { left: 61, size: 6, delay: 4.2, duration: 10.4, drift: -22, spin: 280, color: "#7dd3fc" },
  { left: 69, size: 4, delay: 1.1, duration: 9.0, drift: 16, spin: -190, color: "#ffffff" },
  { left: 77, size: 5, delay: 2.8, duration: 8.6, drift: -14, spin: 230, color: "#38bdf8" },
  { left: 86, size: 4, delay: 3.6, duration: 9.8, drift: 18, spin: -260, color: "#cbd5e1" },
  { left: 93, size: 5, delay: 0.7, duration: 8.9, drift: -20, spin: 200, color: "#e0f2fe" },
  { left: 12, size: 4, delay: 5.1, duration: 11.2, drift: 22, spin: -280, color: "#ffffff" },
  { left: 47, size: 5, delay: 4.7, duration: 10.8, drift: -12, spin: 240, color: "#7dd3fc" },
  { left: 72, size: 4, delay: 5.6, duration: 9.4, drift: 14, spin: -220, color: "#38bdf8" },
];

const TROPHY_BASE_Y = 0.1;
const TROPHY_FLOAT_AMPLITUDE = 0.02;
const ENTRANCE_DURATION = 0.9;

const RECIPIENT_AGE = birthdayConfig.recipient.age;
const RECIPIENT_NAME = birthdayConfig.recipient.displayName.trim() || "ACHIEVER";
const ACHIEVEMENT_LABEL =
  birthdayConfig.celebration.trophyTitle.trim() ||
  `LEVEL ${RECIPIENT_AGE} ACHIEVEMENT`;

const polishedSilverMaterial = {
  color: "#DCE5EF",
  metalness: 0.82,
  roughness: 0.19,
  envMapIntensity: 0.95,
} as const;

const coolSilverMaterial = {
  color: "#C7DDEE",
  metalness: 0.84,
  roughness: 0.16,
  envMapIntensity: 1.05,
} as const;

const champagneGoldMaterial = {
  color: "#D6AE69",
  metalness: 0.78,
  roughness: 0.24,
  envMapIntensity: 0.9,
} as const;

const skyBlueMaterial = {
  color: "#38BDF8",
  emissive: "#0284C7",
  emissiveIntensity: 0.06,
  metalness: 0.32,
  roughness: 0.32,
  envMapIntensity: 0.9,
} as const;

const deepNavyMaterial = {
  color: "#082F49",
  metalness: 0.36,
  roughness: 0.39,
  envMapIntensity: 0.8,
} as const;

const navyEnamelMaterial = {
  color: "#082F49",
  metalness: 0.24,
  roughness: 0.34,
  clearcoat: 0.3,
  clearcoatRoughness: 0.26,
  envMapIntensity: 0.75,
} as const;

const enamelMaterial = {
  metalness: 0.12,
  roughness: 0.24,
  clearcoat: 0.55,
  clearcoatRoughness: 0.18,
  envMapIntensity: 0.9,
} as const;

const DEEP_NAVY_COLOR = new Color("#082F49");
const ROYAL_BLUE_COLOR = new Color("#1D4ED8");
const UPPER_ENAMEL_COLOR = new Color("#4FA8E6");

const OUTER_CUP_POINTS = [
  new Vector2(0.02, -0.72),
  new Vector2(0.52, -0.7),
  new Vector2(0.78, -0.46),
  new Vector2(1.02, 0.26),
  new Vector2(1.18, 0.94),
  new Vector2(1.18, 1.02),
  new Vector2(1.1, 1.02),
  new Vector2(1.02, 0.88),
];

const INNER_CUP_POINTS = [
  new Vector2(1.06, 0.98),
  new Vector2(0.99, 0.9),
  new Vector2(0.84, 0.2),
  new Vector2(0.62, -0.42),
  new Vector2(0.1, -0.54),
];

const HANDLE_CURVE_POINTS = [
  [1.06, 0.62, 0],
  [1.34, 0.7, 0],
  [1.6, 0.48, 0],
  [1.62, 0.16, 0],
  [1.5, -0.12, 0],
  [1.18, -0.28, 0],
  [0.88, -0.12, 0],
] as const;

const HANDLE_COLLAR_POINTS = [
  [1.06, 0.62, 0],
  [0.88, -0.12, 0],
  [-1.06, 0.62, 0],
  [-0.88, -0.12, 0],
] as const;

function smoothstep(min: number, max: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function createEnamelCupGeometry() {
  const geometry = new LatheGeometry(OUTER_CUP_POINTS, 48);
  const positions = geometry.getAttribute("position");
  const colors = new Float32Array(positions.count * 3);
  const color = new Color();

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);

    color.lerpColors(
      DEEP_NAVY_COLOR,
      ROYAL_BLUE_COLOR,
      smoothstep(-0.55, 0.18, y),
    );
    color.lerp(UPPER_ENAMEL_COLOR, smoothstep(0.48, 1.02, y));

    const radius = Math.max(Math.hypot(x, z), 0.001);
    color.offsetHSL(0, 0, Math.max(0, z / radius) * 0.012);
    color.toArray(colors, index * 3);
  }

  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

function createHandleCurve(side: 1 | -1): CatmullRomCurve3 {
  return new CatmullRomCurve3(
    HANDLE_CURVE_POINTS.map(
      ([x, y, z]) => new Vector3(x * side, y, z),
    ),
    false,
    "catmullrom",
    0.5,
  );
}

const RIGHT_HANDLE_CURVE = createHandleCurve(1);
const LEFT_HANDLE_CURVE = createHandleCurve(-1);

function fitFont(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight: number,
): string {
  let size = startSize;

  while (size > 12) {
    const font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    context.font = font;

    if (context.measureText(text).width <= maxWidth) {
      return font;
    }

    size -= 2;
  }

  return `${weight} 12px system-ui, -apple-system, "Segoe UI", sans-serif`;
}

function drawStar(
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  outerRadius: number,
  innerRadius: number,
): void {
  context.beginPath();

  for (let index = 0; index < 10; index += 1) {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;

    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }

  context.closePath();
  context.fill();
  context.stroke();
}

function createEmblemTexture(age: number): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;

  const context = canvas.getContext("2d");
  if (!context) {
    return new CanvasTexture(canvas);
  }

  const background = context.createRadialGradient(220, 180, 30, 256, 256, 250);
  background.addColorStop(0, "#123E5C");
  background.addColorStop(1, "#041827");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "rgba(125, 211, 252, 0.55)";
  context.lineWidth = 6;
  context.beginPath();
  context.arc(256, 256, 226, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "#D6AE69";
  context.strokeStyle = "#F8FAFC";
  context.lineWidth = 5;
  drawStar(context, 256, 168, 78, 34);

  const achievementNumber = String(age);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = fitFont(context, achievementNumber, 360, 180, 800);
  context.fillStyle = "#F8FAFC";
  context.fillText(achievementNumber, 256, 330);

  context.font = '600 30px system-ui, -apple-system, "Segoe UI", sans-serif';
  context.fillStyle = "#D6AE69";
  context.fillText("ACHIEVEMENT", 256, 432);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createNameplateTexture(name: string, label: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 320;

  const context = canvas.getContext("2d");
  if (!context) {
    return new CanvasTexture(canvas);
  }

  const background = context.createLinearGradient(0, 0, 0, canvas.height);
  background.addColorStop(0, "#123E5C");
  background.addColorStop(1, "#041827");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = "#D6AE69";
  context.lineWidth = 10;
  context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  context.strokeStyle = "rgba(220, 229, 239, 0.72)";
  context.lineWidth = 3;
  context.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = fitFont(context, name, canvas.width - 120, 68, 700);
  context.fillStyle = "#F8FAFC";
  context.fillText(name, canvas.width / 2, 126);

  context.font = fitFont(context, label, canvas.width - 150, 38, 600);
  context.fillStyle = "#7DD3FC";
  context.fillText(label, canvas.width / 2, 224);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function subscribeToReducedMotion(onStoreChange: () => void): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");

  query.addEventListener("change", onStoreChange);

  return () => {
    query.removeEventListener("change", onStoreChange);
  };
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ?? canvas.getContext("webgl");

    if (!context) {
      return false;
    }

    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

const ProceduralStudioEnvironment = memo(
  function ProceduralStudioEnvironment() {
    return (
      <Environment
        resolution={128}
        frames={1}
        background={false}
        environmentIntensity={0.9}
      >
        <Lightformer
          form="rect"
          intensity={2.25}
          color="#eaf6ff"
          scale={[4, 2, 1]}
          position={[0, 3.2, 3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#7dd3fc"
          scale={[3, 2, 1]}
          position={[-4, 1.2, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.65}
          color="#ffffff"
          scale={[2.2, 1.2, 1]}
          position={[3.5, 0.5, -2.5]}
          target={[0, 0, 0]}
        />
      </Environment>
    );
  },
);

type SceneReadinessProps = {
  animationEnabled: boolean;
  onStageChange?: CelebrationSceneProps["onStageChange"];
  onReady?: CelebrationSceneProps["onReady"];
  onFallback?: CelebrationSceneProps["onFallback"];
  onContextLost?: CelebrationSceneProps["onContextLost"];
};

function SceneReadiness({
  animationEnabled,
  onStageChange,
  onReady,
  onFallback,
  onContextLost,
}: SceneReadinessProps) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const completedRef = useRef(false);
  const reportedRef = useRef(false);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = gl.domElement;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onStageChange?.("error");
      onContextLost?.();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);

    return () => {
      canvas.removeEventListener("webglcontextlost", handleContextLost);
    };
  }, [gl.domElement, onStageChange, onContextLost]);

  useEffect(() => {
    invalidate();
  }, [animationEnabled, invalidate]);

  useEffect(() => {
    let cancelled = false;

    const fail = () => {
      if (cancelled || completedRef.current || reportedRef.current) {
        return;
      }

      reportedRef.current = true;
      onStageChange?.("error");
      onFallback?.();
    };

    const prepare = async () => {
      if (completedRef.current || reportedRef.current) {
        return;
      }

      if (width <= 0 || height <= 0) {
        fail();
        return;
      }

      onStageChange?.("preparing-scene");

      const context = gl.getContext();

      if (!context || context.isContextLost()) {
        fail();
        return;
      }

      onStageChange?.("compiling-shaders");

      if (typeof gl.compileAsync === "function") {
        await gl.compileAsync(scene, camera);
      } else {
        gl.compile(scene, camera);
      }

      if (cancelled) {
        return;
      }

      if (gl.getContext().isContextLost()) {
        fail();
        return;
      }

      onStageChange?.("rendering-first-frame");

      const renderedBefore = gl.info.render.frame;
      invalidate();

      const waitForFirstFrame = () => {
        frameRef.current = null;

        if (cancelled || completedRef.current || reportedRef.current) {
          return;
        }

        if (gl.getContext().isContextLost()) {
          fail();
          return;
        }

        if (gl.info.render.frame > renderedBefore) {
          completedRef.current = true;
          reportedRef.current = true;
          onReady?.();
          return;
        }

        frameRef.current = window.requestAnimationFrame(waitForFirstFrame);
      };

      frameRef.current = window.requestAnimationFrame(waitForFirstFrame);
    };

    void prepare().catch(fail);

    return () => {
      cancelled = true;

      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [
    gl,
    scene,
    camera,
    invalidate,
    width,
    height,
    onStageChange,
    onReady,
    onFallback,
  ]);

  return null;
}

function CelebrationTrophy({
  reducedMotion,
  animationEnabled,
}: {
  reducedMotion: boolean;
  animationEnabled: boolean;
}) {
  const trophyRef = useRef<Group>(null);
  const entranceStartRef = useRef<number | null>(null);
  const wasAnimationEnabledRef = useRef(animationEnabled);

  const cupGeometry = useMemo(() => createEnamelCupGeometry(), []);
  const emblemTexture = useMemo(() => createEmblemTexture(RECIPIENT_AGE), []);
  const nameplateTexture = useMemo(
    () => createNameplateTexture(RECIPIENT_NAME, ACHIEVEMENT_LABEL),
    [],
  );

  useEffect(
    () => () => {
      cupGeometry.dispose();
      emblemTexture.dispose();
      nameplateTexture.dispose();
    },
    [cupGeometry, emblemTexture, nameplateTexture],
  );

  useEffect(() => {
    if (animationEnabled && !wasAnimationEnabledRef.current) {
      entranceStartRef.current = null;
    }

    wasAnimationEnabledRef.current = animationEnabled;
  }, [animationEnabled]);

  useFrame(({ clock }) => {
    const trophy = trophyRef.current;
    if (!trophy) {
      return;
    }

    if (reducedMotion) {
      trophy.scale.setScalar(1);
      trophy.rotation.y = -0.22;
      trophy.position.y = TROPHY_BASE_Y;
      return;
    }

    if (!animationEnabled) {
      trophy.scale.setScalar(0.88);
      trophy.rotation.y = -0.44;
      trophy.position.y = TROPHY_BASE_Y;
      return;
    }

    const elapsed = clock.getElapsedTime();
    entranceStartRef.current ??= elapsed;
    const entranceProgress = Math.min(
      1,
      (elapsed - entranceStartRef.current) / ENTRANCE_DURATION,
    );
    const eased = 1 - Math.pow(1 - entranceProgress, 3);

    const idleRotation = -0.22 + Math.sin(elapsed * 0.35) * 0.16;
    const floatOffset =
      Math.sin(elapsed * 0.65) * TROPHY_FLOAT_AMPLITUDE * eased;

    trophy.scale.setScalar(0.88 + 0.12 * eased);
    trophy.rotation.y = -0.44 + (idleRotation + 0.44) * eased;
    trophy.position.y = TROPHY_BASE_Y + floatOffset;
  });

  return (
    <group
      ref={trophyRef}
      rotation={[0, -0.22, 0]}
      position={[0, TROPHY_BASE_Y, 0]}
      scale={reducedMotion ? 1 : 0.88}
    >
      <mesh position={[0, 0.08, 0]} geometry={cupGeometry}>
        <meshPhysicalMaterial
          {...enamelMaterial}
          color="#ffffff"
          vertexColors
          side={DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.08, 0]}>
        <latheGeometry args={[INNER_CUP_POINTS, 48]} />
        <meshStandardMaterial {...deepNavyMaterial} side={DoubleSide} />
      </mesh>

      <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.055, 12, 48]} />
        <meshStandardMaterial {...polishedSilverMaterial} />
      </mesh>

      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.925, 0.016, 8, 48]} />
        <meshStandardMaterial {...polishedSilverMaterial} />
      </mesh>

      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.13, 0.014, 8, 48]} />
        <meshStandardMaterial {...champagneGoldMaterial} />
      </mesh>

      <mesh>
        <tubeGeometry args={[RIGHT_HANDLE_CURVE, 32, 0.075, 10, false]} />
        <meshStandardMaterial {...coolSilverMaterial} />
      </mesh>

      <mesh>
        <tubeGeometry args={[LEFT_HANDLE_CURVE, 32, 0.075, 10, false]} />
        <meshStandardMaterial {...coolSilverMaterial} />
      </mesh>

      {HANDLE_COLLAR_POINTS.map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]}>
          <sphereGeometry args={[0.095, 16, 8]} />
          <meshStandardMaterial {...champagneGoldMaterial} />
        </mesh>
      ))}

      <mesh position={[0, 0.3, 1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.14, 48]} />
        <meshStandardMaterial {...polishedSilverMaterial} />
      </mesh>

      <mesh position={[0, 0.3, 1.075]}>
        <torusGeometry args={[0.325, 0.018, 8, 48]} />
        <meshStandardMaterial {...champagneGoldMaterial} />
      </mesh>

      <mesh position={[0, 0.3, 1.082]}>
        <circleGeometry args={[0.29, 48]} />
        <meshBasicMaterial map={emblemTexture} toneMapped={false} />
      </mesh>

      <mesh position={[0, -0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.018, 8, 32]} />
        <meshStandardMaterial {...coolSilverMaterial} />
      </mesh>

      <mesh position={[0, -0.72, 0]}>
        <sphereGeometry args={[0.34, 32, 16]} />
        <meshPhysicalMaterial {...navyEnamelMaterial} />
      </mesh>

      <mesh position={[0, -1.14, 0]}>
        <cylinderGeometry args={[0.17, 0.23, 0.68, 32]} />
        <meshStandardMaterial {...coolSilverMaterial} />
      </mesh>

      <mesh position={[0, -1.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.012, 8, 32]} />
        <meshStandardMaterial {...skyBlueMaterial} />
      </mesh>

      <mesh position={[0, -1.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.232, 0.012, 8, 32]} />
        <meshStandardMaterial {...champagneGoldMaterial} />
      </mesh>

      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry args={[0.72, 0.82, 0.14, 48]} />
        <meshStandardMaterial {...coolSilverMaterial} />
      </mesh>

      <mesh position={[0, -1.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.74, 0.035, 10, 48]} />
        <meshStandardMaterial {...skyBlueMaterial} />
      </mesh>

      <mesh position={[0, -1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.94, 0.022, 10, 48]} />
        <meshStandardMaterial {...champagneGoldMaterial} />
      </mesh>

      <mesh position={[0, -1.62, 0]}>
        <cylinderGeometry args={[0.96, 0.86, 0.12, 48]} />
        <meshStandardMaterial {...deepNavyMaterial} />
      </mesh>

      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry
          args={[0.855, 0.855, 0.28, 32, 1, true, -0.52, 1.04]}
        />
        <meshStandardMaterial {...champagneGoldMaterial} side={DoubleSide} />
      </mesh>

      <mesh position={[0, -1.5, 0]}>
        <cylinderGeometry
          args={[0.862, 0.862, 0.24, 32, 1, true, -0.48, 0.96]}
        />
        <meshBasicMaterial
          map={nameplateTexture}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function CelebrationScene({
  animationEnabled = false,
  onStageChange,
  onReady,
  onFallback,
  onContextLost,
}: CelebrationSceneProps) {
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );
  const [webglSupported] = useState(detectWebGLSupport);

  useEffect(() => {
    if (!webglSupported) {
      onStageChange?.("fallback");
      onFallback?.();
    }
  }, [webglSupported, onStageChange, onFallback]);

  if (!webglSupported) {
    return null;
  }

  const confettiLayerClass = reducedMotion
    ? `${styles.confettiLayer} ${styles.confettiStill}`
    : animationEnabled
      ? styles.confettiLayer
      : `${styles.confettiLayer} ${styles.confettiPaused}`;

  return (
    <div className={styles.celebrationScene} aria-hidden="true">
      <div className={confettiLayerClass} aria-hidden="true">
        {CONFETTI_PIECES.map((piece, index) => (
          <span
            key={index}
            className={styles.confettiPiece}
            style={
              {
                "--confetti-left": `${piece.left}%`,
                "--confetti-size": `${piece.size}px`,
                "--confetti-delay": `${piece.delay}s`,
                "--confetti-duration": `${piece.duration}s`,
                "--confetti-drift": `${piece.drift}px`,
                "--confetti-spin": `${piece.spin}deg`,
                "--confetti-color": piece.color,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <Canvas
        dpr={[1, 1.5]}
        shadows={false}
        frameloop={reducedMotion || !animationEnabled ? "demand" : "always"}
        camera={{ position: [0, 0, 6.5], fov: 34, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        onCreated={({ gl, size }) => {
          const context = gl.getContext();

          if (
            !context ||
            context.isContextLost() ||
            size.width <= 0 ||
            size.height <= 0
          ) {
            onStageChange?.("error");
            onFallback?.();
            return;
          }

          onStageChange?.("preparing-scene");
        }}
      >
        <ProceduralStudioEnvironment />

        <ambientLight intensity={1.35} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} />
        <directionalLight
          position={[-4, 2, 3]}
          intensity={0.85}
          color="#bfe6ff"
        />
        <pointLight position={[0, -2, 3]} intensity={0.45} color="#7dd3fc" />

        <CelebrationTrophy
          reducedMotion={reducedMotion}
          animationEnabled={animationEnabled}
        />

        <SceneReadiness
          animationEnabled={animationEnabled}
          onStageChange={onStageChange}
          onReady={onReady}
          onFallback={onFallback}
          onContextLost={onContextLost}
        />
      </Canvas>
    </div>
  );
}
