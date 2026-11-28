import styles from "./experience-shell.module.css";

export function CelebrationFallback() {
  return (
    <div className={styles.celebrationSceneFallback} aria-hidden="true">
      <div className={styles.fallbackTrophy}>
        <span className={styles.fallbackHandleLeft} />
        <span className={styles.fallbackHandleRight} />
        <span className={styles.fallbackCup} />
        <span className={styles.fallbackRim} />
        <span className={styles.fallbackStem} />
        <span className={styles.fallbackAccent} />
        <span className={styles.fallbackBaseSmall} />
        <span className={styles.fallbackBaseLarge} />
      </div>
    </div>
  );
}
