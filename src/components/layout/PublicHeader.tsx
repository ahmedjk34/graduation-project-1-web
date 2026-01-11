"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuMenu, LuX } from "react-icons/lu";
import styles from "./PublicHeader.module.css";

export const PublicHeader = () => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => pathname === path;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.container}>
          <Link href="/" className={styles.logo}>
            CircuitAI
          </Link>

          <nav className={styles.nav}>
            <Link
              href="/"
              className={`${styles.navLink} ${
                isActive("/") ? styles.activeLink : ""
              }`}
            >
              Home
            </Link>
            <Link
              href="/about"
              className={`${styles.navLink} ${
                isActive("/about") ? styles.activeLink : ""
              }`}
            >
              About
            </Link>
            <Link
              href="/contact"
              className={`${styles.navLink} ${
                isActive("/contact") ? styles.activeLink : ""
              }`}
            >
              Contact
            </Link>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href="/authentication" className={styles.button}>
              [LAUNCH]
            </Link>
            <button
              className={styles.mobileToggle}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <LuX size={20} /> : <LuMenu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          style={{
            position: "fixed",
            top: "5.5rem",
            left: "50%",
            transform: "translateX(-50%)",
            width: "calc(100% - 3rem)",
            maxWidth: "1400px",
            background: "rgba(11, 17, 32, 0.98)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(59, 130, 246, 0.2)",
            borderRadius: "16px",
            padding: "1.5rem",
            zIndex: 99,
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <Link
            href="/"
            className={styles.navLink}
            onClick={() => setMobileMenuOpen(false)}
            style={{ display: "block" }}
          >
            Home
          </Link>
          <Link
            href="/about"
            className={styles.navLink}
            onClick={() => setMobileMenuOpen(false)}
            style={{ display: "block" }}
          >
            About
          </Link>
          <Link
            href="/contact"
            className={styles.navLink}
            onClick={() => setMobileMenuOpen(false)}
            style={{ display: "block" }}
          >
            Contact
          </Link>
          <Link
            href="/authentication"
            className={styles.button}
            onClick={() => setMobileMenuOpen(false)}
            style={{ display: "block", textAlign: "center" }}
          >
            [LAUNCH]
          </Link>
        </div>
      )}
    </>
  );
};
