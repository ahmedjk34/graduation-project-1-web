"use client";

import Link from "next/link";
import { LuCode, LuZap } from "react-icons/lu";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/about.module.css";

export default function About() {
  return (
    <div className={styles.aboutPage}>
      <Header />

      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          {/* Intro */}
          <section>
            <h1 className={styles.pageTitle}>About CircuitAI</h1>
            <div className={styles.contentText}>
              <p>
                CircuitAI is a graduation project built by final-year students
                in the Electrical and Computer Engineering department at
                An-Najah National University.
              </p>
              <p>
                This project represents months of research, development, and
                collaboration between students who experienced firsthand the
                challenges of learning circuit theory and applying it in
                practice.
              </p>
              <p>
                By students, for students — CircuitAI is designed to bridge the
                gap between classroom theory and hands-on lab work.
              </p>
            </div>
          </section>

          {/* The Team */}
          <section>
            <h2 className={styles.sectionHeading}>The team</h2>
            <div className={styles.teamLayout}>
              <div className={`${styles.card} ${styles.teamMemberCard}`}>
                <LuCode className={styles.roleIcon} />
                <h3 className={styles.roleTitle}>Backend & AI Engineer</h3>
                <p className={styles.roleDescription}>
                  Building the AI tutor and integrating it with course
                  materials. Developing the simulation engine and knowledge
                  base.
                </p>
              </div>

              <div className={`${styles.card} ${styles.teamMemberCard}`}>
                <LuZap className={styles.roleIcon} />
                <h3 className={styles.roleTitle}>Frontend & UX Engineer</h3>
                <p className={styles.roleDescription}>
                  Creating the interactive workspace and user interface.
                  Ensuring the platform is intuitive and accessible.
                </p>
              </div>
            </div>
            <div className={`${styles.card} ${styles.teamNote}`}>
              <p className={styles.noteText}>
                We are students building CircuitAI as our capstone graduation
                project under faculty supervision.
              </p>
            </div>
          </section>

          {/* Why We Built It */}
          <section>
            <h2 className={styles.sectionHeading}>
              From lab frustrations to a better tool
            </h2>
            <div className={styles.contentText}>
              <p>
                During our studies, we encountered several persistent
                challenges:
              </p>
              <ul className={styles.bulletList}>
                <li>Limited lab time with crowded equipment schedules</li>
                <li>
                  Generic AI tools giving incorrect circuit advice or unsafe
                  suggestions
                </li>
                <li>
                  Difficulty connecting abstract formulas from slides to
                  physical circuits
                </li>
                <li>
                  Lack of practice opportunities before high-stakes lab exams
                </li>
              </ul>
              <p>
                These frustrations led us to create CircuitAI — a platform that
                addresses each of these pain points:
              </p>
              <ul className={styles.bulletList}>
                <li>
                  A domain-specific AI tutor trained on electrical engineering
                  concepts
                </li>
                <li>An interactive simulator with instant visual feedback</li>
                <li>
                  A platform aligned with An-Najah's actual curriculum and lab
                  assignments
                </li>
                <li>Unlimited practice time accessible from anywhere</li>
              </ul>
            </div>
          </section>

          {/* Academic Context */}
          <section>
            <h2 className={styles.sectionHeading}>
              Graduation project & research
            </h2>
            <div className={`${styles.card} ${styles.infoCard}`}>
              <div className={styles.contentText}>
                <p>
                  This project is part of the Graduation Project I/II course
                  sequence, representing the culmination of our undergraduate
                  studies.
                </p>
                <p style={{ fontWeight: 500, color: "var(--foreground)" }}>
                  Project goals:
                </p>
                <ul className={styles.bulletList}>
                  <li>
                    Evaluate if a domain-specific AI tutor improves circuit
                    understanding
                  </li>
                  <li>
                    Provide a safe practice environment outside physical labs
                  </li>
                  <li>
                    Demonstrate the feasibility of course-integrated learning
                    tools
                  </li>
                  <li>Create a foundation for future student improvements</li>
                </ul>
                <p>
                  CircuitAI is currently a prototype and pilot implementation.
                  It is not yet a commercial product. Performance and features
                  are scoped to meet the requirements of our graduation project
                  and initial research objectives.
                </p>
              </div>
            </div>
          </section>

          {/* How It's Built */}
          <section>
            <h2 className={styles.sectionHeading}>Under the hood</h2>
            <div className={styles.techLayout}>
              <div className={`${styles.card} ${styles.techItem}`}>
                <h3 className={styles.techTitle}>Web Application</h3>
                <p className={styles.roleDescription}>
                  Modern React-based interface for building and simulating
                  circuits with real-time visual feedback.
                </p>
              </div>

              <div className={`${styles.card} ${styles.techItem}`}>
                <h3 className={styles.techTitle}>Backend Services</h3>
                <p className={styles.roleDescription}>
                  Scalable API for circuit simulation and AI-powered tutoring
                  responses.
                </p>
              </div>

              <div className={`${styles.card} ${styles.techItem}`}>
                <h3 className={styles.techTitle}>Knowledge Base</h3>
                <p className={styles.roleDescription}>
                  Built from course materials, textbooks, and verified circuit
                  examples from An-Najah curriculum.
                </p>
              </div>

              <div className={`${styles.card} ${styles.techItem}`}>
                <h3 className={styles.techTitle}>Simulation Engine</h3>
                <p className={styles.roleDescription}>
                  Custom circuit solver with support for DC, AC, and transient
                  analysis.
                </p>
              </div>
            </div>
          </section>

          {/* What's Next */}
          <section>
            <h2 className={styles.sectionHeading}>Future plans</h2>
            <div className={`${styles.card} ${styles.infoCard}`}>
              <ul className={styles.futurePlansList}>
                <li className={styles.futurePlanItem}>
                  <span className={styles.arrowIcon}>→</span>
                  <span style={{ lineHeight: 1.625 }}>
                    Extend support to more courses across different years and
                    specializations
                  </span>
                </li>
                <li className={styles.futurePlanItem}>
                  <span className={styles.arrowIcon}>→</span>
                  <span style={{ lineHeight: 1.625 }}>
                    Open-source parts of the codebase for academic and
                    educational use
                  </span>
                </li>
                <li className={styles.futurePlanItem}>
                  <span className={styles.arrowIcon}>→</span>
                  <span style={{ lineHeight: 1.625 }}>
                    Enable future student cohorts to improve and maintain
                    CircuitAI as their own projects
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* CTA */}
          <section className={styles.ctaWrapper}>
            <div className={styles.ctaButtons}>
              <Link
                href="/authentication"
                className={`${styles.button} ${styles.buttonLarge}`}
              >
                Try CircuitAI
              </Link>
              <Link
                href="/contact"
                className={`${styles.button} ${styles.buttonLarge} ${styles.buttonOutline}`}
              >
                Contact us
              </Link>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
