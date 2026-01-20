"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FaMicrochip, FaBolt, FaArrowRight } from "react-icons/fa";
import { LuCircuitBoard, LuZap } from "react-icons/lu";
import styles from "@/styles/simulator-landing.module.css";

export default function SimulatorLandingPage() {
  const router = useRouter();

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.mainTitle}>CHOOSE YOUR SIMULATOR</h1>
          <p className={styles.subtitle}>
            Select your circuit simulation environment
          </p>
        </div>

        <div className={styles.splitContainer}>
          <div
            className={`${styles.simulatorHalf} ${styles.digitalHalf}`}
            onClick={() => router.push("/simulator/digital")}
          >
            <div className={styles.halfContent}>
              <div className={styles.iconWrapper}>
                <FaMicrochip className={styles.mainIcon} />
                <div className={styles.iconGlow}></div>
              </div>

              <h2 className={styles.halfTitle}>DIGITAL</h2>
              <p className={styles.halfSubtitle}>Logic Circuits</p>

              <div className={styles.featuresList}>
                <div className={styles.feature}>
                  <LuCircuitBoard className={styles.featureIcon} />
                  <span>Logic Gates & Flip-Flops</span>
                </div>
                <div className={styles.feature}>
                  <LuCircuitBoard className={styles.featureIcon} />
                  <span>Real-time Simulation</span>
                </div>
                <div className={styles.feature}>
                  <LuCircuitBoard className={styles.featureIcon} />
                  <span>Truth Table Analysis</span>
                </div>
              </div>

              <div className={styles.ctaButton}>
                <span>Enter Digital Simulator</span>
                <FaArrowRight className={styles.arrowIcon} />
              </div>

              <div className={styles.stats}>
                <div className={styles.stat}>
                  <span className={styles.statValue}>15+</span>
                  <span className={styles.statLabel}>Components</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statValue}>∞</span>
                  <span className={styles.statLabel}>Possibilities</span>
                </div>
              </div>
            </div>

            <div className={styles.halfOverlay}></div>
            <div className={styles.halfPattern}></div>
          </div>

          <div className={styles.divider}>
            <div className={styles.dividerLine}></div>
            <div className={styles.dividerText}>OR</div>
            <div className={styles.dividerLine}></div>
          </div>

          <div
            className={`${styles.simulatorHalf} ${styles.electricalHalf}`}
            onClick={() => router.push("/simulator/electrical")}
          >
            <div className={styles.halfContent}>
              <div className={styles.iconWrapper}>
                <FaBolt className={styles.mainIcon} />
                <div className={styles.iconGlow}></div>
              </div>

              <h2 className={styles.halfTitle}>ELECTRICAL</h2>
              <p className={styles.halfSubtitle}>Analog Circuits</p>

              <div className={styles.featuresList}>
                <div className={styles.feature}>
                  <LuZap className={styles.featureIcon} />
                  <span>Resistors, Capacitors & More</span>
                </div>
                <div className={styles.feature}>
                  <LuZap className={styles.featureIcon} />
                  <span>Voltage & Current Analysis</span>
                </div>
                <div className={styles.feature}>
                  <LuZap className={styles.featureIcon} />
                  <span>Python Backend Simulation</span>
                </div>
              </div>

              <div className={styles.ctaButton}>
                <span>Enter Electrical Simulator</span>
                <FaArrowRight className={styles.arrowIcon} />
              </div>

              <div className={styles.stats}>
                <div className={styles.stat}>
                  <span className={styles.statValue}>6+</span>
                  <span className={styles.statLabel}>Components</span>
                </div>
                <div className={styles.stat}>
                  <span className={styles.statValue}>⚡</span>
                  <span className={styles.statLabel}>Powered</span>
                </div>
              </div>
            </div>

            <div className={styles.halfOverlay}></div>
            <div className={styles.halfPattern}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
