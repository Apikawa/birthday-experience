"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";

import { birthdayConfig } from "@/config/birthday.config";
import { creatorChannelSnapshot } from "@/data/creator-channel.generated";
import { hasCreatorShowcase } from "@/lib/creator-showcase";

import styles from "./experience-shell.module.css";
import { CreatorShowcaseView } from "./creator-showcase-view";
import showcaseStyles from "./creator-showcase-view.module.css";
import journeyStyles from "./full-journey-view.module.css";
import {
  BirthdayGreetingSection,
  FinalCelebrationSection,
  PlayerIdentitySection,
} from "./journey-sections";

const GREETING_SECTION_ID = "journey-greeting";
const IDENTITY_SECTION_ID = "journey-player-identity";
const SHOWCASE_SECTION_ID = "journey-creator-showcase";
const FINAL_SECTION_ID = "journey-final-celebration";

const ALL_SECTION_IDS = [
  GREETING_SECTION_ID,
  IDENTITY_SECTION_ID,
  SHOWCASE_SECTION_ID,
  FINAL_SECTION_ID,
] as const;

const SECTION_IDS_WITHOUT_SHOWCASE = [
  GREETING_SECTION_ID,
  IDENTITY_SECTION_ID,
  FINAL_SECTION_ID,
] as const;

type NavigationItem = {
  id: string;
  label: string;
};

const ALL_NAV_ITEMS: NavigationItem[] = [
  { id: GREETING_SECTION_ID, label: "Birthday Greeting" },
  { id: IDENTITY_SECTION_ID, label: "Player Identity" },
  { id: SHOWCASE_SECTION_ID, label: "Creator Showcase" },
  { id: FINAL_SECTION_ID, label: "Final Celebration" },
];

const NAV_ITEMS_WITHOUT_SHOWCASE: NavigationItem[] = [
  { id: GREETING_SECTION_ID, label: "Birthday Greeting" },
  { id: IDENTITY_SECTION_ID, label: "Player Identity" },
  { id: FINAL_SECTION_ID, label: "Final Celebration" },
];

type FullJourneyViewProps = {
  onReturn: () => void;
  showSceneFallback: boolean;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatStep(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function canUseEntranceMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function canUseDecorativeMotion(): boolean {
  if (
    !canUseEntranceMotion() ||
    typeof window.requestAnimationFrame !== "function"
  ) {
    return false;
  }

  return !window.matchMedia("(hover: none), (pointer: coarse)").matches;
}

export function FullJourneyView({
  onReturn,
  showSceneFallback,
}: FullJourneyViewProps) {
  const creatorShowcaseEnabled = hasCreatorShowcase(
    birthdayConfig.recipient.creator,
  );
  const journeyRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const greetingAmbientRef = useRef<HTMLDivElement | null>(null);
  const showcaseAmbientRef = useRef<HTMLDivElement | null>(null);
  const finalAmbientRef = useRef<HTMLDivElement | null>(null);
  const pendingSectionRef = useRef<string | null>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const parallaxEnabledRef = useRef(false);
  const [navHeight, setNavHeight] = useState(0);
  const [activeSection, setActiveSection] = useState<string>(
    GREETING_SECTION_ID,
  );

  const navItems = creatorShowcaseEnabled
    ? ALL_NAV_ITEMS
    : NAV_ITEMS_WITHOUT_SHOWCASE;
  const activeIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeSection),
  );
  const activeItem = navItems[activeIndex];
  const positionLabel = `${formatStep(activeIndex)} / ${formatStep(
    navItems.length - 1,
  )}`;

  const journeyStyle = {
    "--journey-nav-height": `${navHeight}px`,
  } as CSSProperties;

  const syncActiveSection = useCallback(() => {
    const sectionIds = creatorShowcaseEnabled
      ? ALL_SECTION_IDS
      : SECTION_IDS_WITHOUT_SHOWCASE;
    const navigationBottom =
      navRef.current?.getBoundingClientRect().bottom ?? 0;
    const readingLine = navigationBottom + 1;
    let nextActive: string = sectionIds[0];

    for (const sectionId of sectionIds) {
      const section = document.getElementById(sectionId);

      if (!section) {
        continue;
      }

      if (section.getBoundingClientRect().top <= readingLine) {
        nextActive = sectionId;
        continue;
      }

      break;
    }

    const pendingSection = pendingSectionRef.current;

    if (pendingSection && nextActive !== pendingSection) {
      return;
    }

    if (pendingSection) {
      pendingSectionRef.current = null;
    }

    setActiveSection((current) =>
      current === nextActive ? current : nextActive,
    );
  }, [creatorShowcaseEnabled]);

  const updateDecorativeParallax = useCallback(() => {
    if (!parallaxEnabledRef.current) {
      return;
    }

    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight;

    if (!viewportHeight) {
      return;
    }

    const targets = [
      {
        element: greetingAmbientRef.current,
        sectionId: GREETING_SECTION_ID,
        range: 10,
      },
      {
        element: showcaseAmbientRef.current,
        sectionId: SHOWCASE_SECTION_ID,
        range: 12,
      },
      {
        element: finalAmbientRef.current,
        sectionId: FINAL_SECTION_ID,
        range: 10,
      },
    ];

    targets.forEach(({ element, sectionId, range }) => {
      const section = document.getElementById(sectionId);

      if (!element || !section) {
        return;
      }

      const rect = section.getBoundingClientRect();
      const travel = viewportHeight + rect.height;

      if (travel <= 0) {
        return;
      }

      const progress = Math.max(
        0,
        Math.min(1, (viewportHeight - rect.top) / travel),
      );
      const shift = (progress * 2 - 1) * range;

      element.style.setProperty("--ambient-shift", `${shift.toFixed(2)}px`);
    });
  }, []);

  const scheduleScrollWork = useCallback(() => {
    if (scrollFrameRef.current !== null) {
      return;
    }

    scrollFrameRef.current = window.requestAnimationFrame(() => {
      scrollFrameRef.current = null;
      syncActiveSection();
      updateDecorativeParallax();
    });
  }, [syncActiveSection, updateDecorativeParallax]);

  const clearPendingSection = useCallback(() => {
    if (!pendingSectionRef.current) {
      return;
    }

    pendingSectionRef.current = null;
    scheduleScrollWork();
  }, [scheduleScrollWork]);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      if (typeof document === "undefined") {
        return;
      }

      const section = document.getElementById(sectionId);

      if (!section) {
        return;
      }

      const navigationHeight =
        navRef.current?.getBoundingClientRect().height ?? 0;
      const targetTop =
        window.scrollY + section.getBoundingClientRect().top - navigationHeight;

      pendingSectionRef.current = sectionId;
      setActiveSection(sectionId);

      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });

      scheduleScrollWork();
    },
    [scheduleScrollWork],
  );

  const scrollToShowcase = useCallback(
    () => scrollToSection(SHOWCASE_SECTION_ID),
    [scrollToSection],
  );
  const scrollToFinal = useCallback(
    () => scrollToSection(FINAL_SECTION_ID),
    [scrollToSection],
  );

  useLayoutEffect(() => {
    const root = journeyRef.current;

    if (!root || !canUseEntranceMotion()) {
      parallaxEnabledRef.current = false;
      return;
    }

    parallaxEnabledRef.current = canUseDecorativeMotion();

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: none), (pointer: coarse)");
    const updateParallaxAbility = () => {
      parallaxEnabledRef.current = canUseDecorativeMotion();

      if (parallaxEnabledRef.current) {
        scheduleScrollWork();
        return;
      }

      [
        greetingAmbientRef.current,
        showcaseAmbientRef.current,
        finalAmbientRef.current,
      ].forEach((element) => {
        element?.style.removeProperty("--ambient-shift");
      });
    };

    motionQuery.addEventListener?.("change", updateParallaxAbility);
    pointerQuery.addEventListener?.("change", updateParallaxAbility);

    const removeMotionListeners = () => {
      motionQuery.removeEventListener?.("change", updateParallaxAbility);
      pointerQuery.removeEventListener?.("change", updateParallaxAbility);
      parallaxEnabledRef.current = false;
    };

    if (typeof IntersectionObserver === "undefined") {
      return removeMotionListeners;
    }

    const sectionIds = creatorShowcaseEnabled
      ? ALL_SECTION_IDS
      : SECTION_IDS_WITHOUT_SHOWCASE;

    let observer: IntersectionObserver | null = null;

    try {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }

            entry.target.parentElement?.classList.add(
              journeyStyles.revealVisible,
            );
            observer?.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
    } catch {
      return removeMotionListeners;
    }

    const targets: HTMLElement[] = [];
    let observeFailed = false;

    sectionIds.forEach((sectionId) => {
      const section = document.getElementById(sectionId);
      const content =
        section?.querySelector<HTMLElement>(
          `.${journeyStyles.sectionContent}`,
        ) ?? null;

      if (!section || !content) {
        return;
      }

      targets.push(content);

      try {
        observer?.observe(content);
      } catch {
        observeFailed = true;
      }
    });

    if (observeFailed || targets.length === 0) {
      observer.disconnect();
      return removeMotionListeners;
    }

    root.classList.add(journeyStyles.revealEnabled);

    return () => {
      observer?.disconnect();
      root.classList.remove(journeyStyles.revealEnabled);

      sectionIds.forEach((sectionId) => {
        document
          .getElementById(sectionId)
          ?.classList.remove(journeyStyles.revealVisible);
      });

      removeMotionListeners();
    };
  }, [creatorShowcaseEnabled, scheduleScrollWork]);

  useEffect(() => {
    const nav = navRef.current;

    if (!nav) {
      return;
    }

    const measure = () => {
      setNavHeight(Math.round(nav.getBoundingClientRect().height));
    };
    const frame = window.requestAnimationFrame(measure);
    let resizeObserver: ResizeObserver | null = null;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(nav);
    }

    window.addEventListener("resize", measure);

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    scheduleScrollWork();

    const handleScroll = () => {
      scheduleScrollWork();
    };
    const handleResize = () => {
      scheduleScrollWork();
    };
    const handleManualScrollIntent = () => {
      clearPendingSection();
    };
    const handleKeydown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "PageDown" ||
        event.key === "PageUp" ||
        event.key === "Home" ||
        event.key === "End" ||
        event.key === " "
      ) {
        clearPendingSection();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    window.addEventListener("wheel", handleManualScrollIntent, {
      passive: true,
    });
    window.addEventListener("touchstart", handleManualScrollIntent, {
      passive: true,
    });
    window.addEventListener("keydown", handleKeydown);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("wheel", handleManualScrollIntent);
      window.removeEventListener("touchstart", handleManualScrollIntent);
      window.removeEventListener("keydown", handleKeydown);

      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, [clearPendingSection, scheduleScrollWork]);

  return (
    <main
      ref={journeyRef}
      className={journeyStyles.journey}
      style={journeyStyle}
      aria-label="Full birthday experience"
    >
      <nav
        ref={navRef}
        className={journeyStyles.progressNav}
        aria-label="Journey progress"
      >
        <div className={journeyStyles.progressInner}>
          <div className={journeyStyles.progressMeta}>
            <span className={journeyStyles.progressKicker} aria-hidden="true">
              Journey
            </span>

            <span
              className={journeyStyles.progressPosition}
              aria-hidden="true"
            >
              {positionLabel}
            </span>

            <span
              className={journeyStyles.progressActiveLabel}
              aria-hidden="true"
            >
              {activeItem.label}
            </span>
          </div>

          <ol className={journeyStyles.progressSteps}>
            {navItems.map((item, index) => {
              const isActive = item.id === activeSection;

              return (
                <li key={item.id} className={journeyStyles.progressStep}>
                  <button
                    type="button"
                    className={`${journeyStyles.stepButton} ${
                      isActive ? journeyStyles.stepActive : ""
                    }`}
                    aria-label={`Go to ${item.label}`}
                    aria-current={isActive ? "step" : undefined}
                    onClick={() => scrollToSection(item.id)}
                  >
                    <span
                      className={journeyStyles.stepIndex}
                      aria-hidden="true"
                    >
                      {formatStep(index)}
                    </span>

                    <span className={journeyStyles.stepLabel}>
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <button
            type="button"
            className={`${styles.secondaryButton} ${journeyStyles.navReturn}`}
            onClick={onReturn}
          >
            Back to Ending
          </button>
        </div>
      </nav>

      <section
        id={GREETING_SECTION_ID}
        className={`${journeyStyles.section} ${journeyStyles.greetingSection} ${styles.birthdayView}`}
        aria-labelledby="journey-greeting-title"
      >
        <div
          ref={greetingAmbientRef}
          className={`${journeyStyles.ambient} ${journeyStyles.greetingAmbient}`}
          aria-hidden="true"
        >
          <span
            className={`${journeyStyles.ambientOrb} ${journeyStyles.greetingOrb}`}
          />
        </div>

        <div
          className={`${journeyStyles.sectionContent} ${journeyStyles.greetingContent}`}
        >
          <BirthdayGreetingSection
            headingLevel="h1"
            headingId="journey-greeting-title"
          />
        </div>
      </section>

      <section
        id={IDENTITY_SECTION_ID}
        className={`${journeyStyles.section} ${journeyStyles.identitySection} ${styles.identityView}`}
        aria-labelledby="journey-player-identity-title"
      >
        <div
          className={`${journeyStyles.sectionContent} ${journeyStyles.identityContent}`}
        >
          <PlayerIdentitySection
            headingLevel="h2"
            headingId="journey-player-identity-title"
            onContinue={creatorShowcaseEnabled ? scrollToShowcase : scrollToFinal}
            continueLabel={creatorShowcaseEnabled ? "View Channel" : "Continue"}
          />
        </div>
      </section>

      {creatorShowcaseEnabled ? (
        <section
          id={SHOWCASE_SECTION_ID}
          className={`${journeyStyles.section} ${journeyStyles.showcaseSection} ${showcaseStyles.showcaseView}`}
          aria-labelledby="journey-creator-showcase-title"
        >
          <div
            ref={showcaseAmbientRef}
            className={`${journeyStyles.ambient} ${journeyStyles.showcaseAmbient}`}
            aria-hidden="true"
          >
            <span
              className={`${journeyStyles.ambientOrb} ${journeyStyles.showcaseOrbLeft}`}
            />

            <span
              className={`${journeyStyles.ambientOrb} ${journeyStyles.showcaseOrbRight}`}
            />
          </div>

          <div
            className={`${journeyStyles.sectionContent} ${journeyStyles.showcaseContent}`}
          >
            <CreatorShowcaseView
              creator={birthdayConfig.recipient.creator}
              snapshot={creatorChannelSnapshot}
              onContinueToCelebration={scrollToFinal}
              headingLevel="h2"
              headingId="journey-creator-showcase-title"
            />
          </div>
        </section>
      ) : null}

      <section
        id={FINAL_SECTION_ID}
        className={`${journeyStyles.section} ${journeyStyles.finalSection} ${styles.celebrationView}`}
        aria-labelledby="journey-final-celebration-title"
      >
        <div
          ref={finalAmbientRef}
          className={`${journeyStyles.ambient} ${journeyStyles.finalAmbient}`}
          aria-hidden="true"
        >
          <span
            className={`${journeyStyles.ambientOrb} ${journeyStyles.finalOrbTop}`}
          />

          <span
            className={`${journeyStyles.ambientOrb} ${journeyStyles.finalOrbBottom}`}
          />
        </div>

        <div
          className={`${journeyStyles.sectionContent} ${journeyStyles.finalContent}`}
        >
          <FinalCelebrationSection
            headingLevel="h2"
            headingId="journey-final-celebration-title"
            showSceneFallback={showSceneFallback}
          />

          <div className={journeyStyles.finalActions}>
            <button
              type="button"
              className={`${styles.primaryButton} ${journeyStyles.backButton}`}
              onClick={onReturn}
            >
              Back to Ending
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
