import Link from "next/link";
import styles from "./Footer.module.css";

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.statusBar}>
            <div className={styles.statusItem}>
              <span className={styles.statusLabel}>SYSTEM</span>
              <span className={styles.statusValue}>ONLINE</span>
            </div>
            <span className={styles.divider}>|</span>
            <div className={styles.statusItem}>
              <span className={styles.statusLabel}>VERSION</span>
              <span className={styles.statusValue}>1.0.0</span>
            </div>
            <span className={styles.divider}>|</span>
            <div className={styles.statusItem}>
              <span className={styles.text}>
                © {currentYear} An-Najah Engineering
              </span>
            </div>
          </div>
          <div className={styles.links}>
            <Link href="/about" className={styles.link}>
              /about
            </Link>
            <Link href="/contact" className={styles.link}>
              /contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
