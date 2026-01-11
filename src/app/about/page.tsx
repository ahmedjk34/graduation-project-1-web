"use client";

import Link from "next/link";
import { LuCode, LuZap, LuServer, LuDatabase, LuBrain, LuCpu } from "react-icons/lu";
import styles from "@/styles/about.module.css";

export default function About() {
  return (
    <div className={styles.aboutPage}>

      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          {/* Project Header */}
          <div className={styles.projectHeader}>
            <h1 className={styles.projectTitle}>CircuitAI</h1>
            <p className={styles.projectSubtitle}>
              A graduation project by An-Najah Engineering students
            </p>
          </div>

          {/* Project Log: Origin */}
          <section className={styles.logEntry}>
            <div className={styles.logTimestamp}>ORIGIN</div>
            <h2 className={styles.logTitle}>From Lab Frustrations to a Better Tool</h2>
            <div className={styles.logContent}>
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
              <p className={styles.highlight}>
                By students, for students — CircuitAI bridges the gap between 
                classroom theory and hands-on lab work.
              </p>
            </div>
          </section>

          {/* Project Log: Challenges */}
          <section className={styles.logEntry}>
            <div className={styles.logTimestamp}>CHALLENGES</div>
            <h2 className={styles.logTitle}>What We Faced</h2>
            <div className={styles.logContent}>
              <p>During our studies, we encountered several persistent challenges:</p>
              <ul className={styles.logList}>
                <li>Limited lab time with crowded equipment schedules</li>
                <li>Generic AI tools giving incorrect circuit advice or unsafe suggestions</li>
                <li>Difficulty connecting abstract formulas from slides to physical circuits</li>
                <li>Lack of practice opportunities before high-stakes lab exams</li>
              </ul>
            </div>
          </section>

          {/* Project Log: Solution */}
          <section className={styles.logEntry}>
            <div className={styles.logTimestamp}>SOLUTION</div>
            <h2 className={styles.logTitle}>How CircuitAI Addresses These</h2>
            <div className={styles.logContent}>
              <p>These frustrations led us to create CircuitAI — a platform that addresses each pain point:</p>
              <ul className={styles.logList}>
                <li>A domain-specific AI tutor trained on electrical engineering concepts</li>
                <li>An interactive simulator with instant visual feedback</li>
                <li>A platform aligned with An-Najah's actual curriculum and lab assignments</li>
                <li>Unlimited practice time accessible from anywhere</li>
              </ul>
            </div>
          </section>

          {/* Crew Section */}
          <section className={styles.crewSection}>
            <h2 className={styles.crewTitle}>The Crew</h2>
            
            <div className={styles.crewGrid}>
              <div className={styles.crewCard}>
                <div className={styles.crewBadge}>BACKEND_AI</div>
                <LuCode size={48} style={{ color: "#3B82F6", marginBottom: "1rem" }} />
                <h3 className={styles.crewName}>Backend & AI Engineer</h3>
                <p className={styles.crewRole}>Role: AI Tutor & Simulation Engine</p>
                <p className={styles.crewDescription}>
                  Building the AI tutor and integrating it with course materials. 
                  Developing the simulation engine and knowledge base that powers 
                  CircuitAI's intelligent responses.
                </p>
              </div>

              <div className={styles.crewCard}>
                <div className={styles.crewBadge}>FRONTEND_UX</div>
                <LuZap size={48} style={{ color: "#3B82F6", marginBottom: "1rem" }} />
                <h3 className={styles.crewName}>Frontend & UX Engineer</h3>
                <p className={styles.crewRole}>Role: Interactive Workspace & UI</p>
                <p className={styles.crewDescription}>
                  Creating the interactive workspace and user interface. 
                  Ensuring the platform is intuitive, accessible, and provides 
                  a seamless experience for students and instructors.
                </p>
              </div>
            </div>

            <div className={styles.crewNote}>
              [NOTE] We are students building CircuitAI as our capstone graduation 
              project under faculty supervision at An-Najah National University.
            </div>
          </section>

          {/* Project Log: Research Context */}
          <section className={styles.logEntry}>
            <div className={styles.logTimestamp}>RESEARCH</div>
            <h2 className={styles.logTitle}>Graduation Project & Research Context</h2>
            <div className={styles.logContent}>
              <p>
                This project is part of the Graduation Project I/II course
                sequence, representing the culmination of our undergraduate
                studies.
              </p>
              <p className={styles.highlight}>Project Goals:</p>
              <ul className={styles.logList}>
                <li>Evaluate if a domain-specific AI tutor improves circuit understanding</li>
                <li>Provide a safe practice environment outside physical labs</li>
                <li>Demonstrate the feasibility of course-integrated learning tools</li>
                <li>Create a foundation for future student improvements</li>
              </ul>
              <p>
                CircuitAI is currently a prototype and pilot implementation.
                It is not yet a commercial product. Performance and features
                are scoped to meet the requirements of our graduation project
                and initial research objectives.
              </p>
            </div>
          </section>

          {/* Engine Specs */}
          <section className={styles.specsSection}>
            <h2 className={styles.specsTitle}>Engine Specs</h2>
            
            <div className={styles.specsGrid}>
              <div className={styles.specCard}>
                <div className={styles.specLabel}>COMPONENT</div>
                <LuCpu size={32} style={{ color: "#3B82F6", marginBottom: "0.5rem" }} />
                <div className={styles.specValue}>Web Application</div>
                <p className={styles.specDescription}>
                  Modern React-based interface for building and simulating
                  circuits with real-time visual feedback.
                </p>
              </div>

              <div className={styles.specCard}>
                <div className={styles.specLabel}>COMPONENT</div>
                <LuServer size={32} style={{ color: "#3B82F6", marginBottom: "0.5rem" }} />
                <div className={styles.specValue}>Backend Services</div>
                <p className={styles.specDescription}>
                  Scalable API for circuit simulation and AI-powered tutoring
                  responses.
                </p>
              </div>

              <div className={styles.specCard}>
                <div className={styles.specLabel}>COMPONENT</div>
                <LuDatabase size={32} style={{ color: "#3B82F6", marginBottom: "0.5rem" }} />
                <div className={styles.specValue}>Knowledge Base</div>
                <p className={styles.specDescription}>
                  Built from course materials, textbooks, and verified circuit
                  examples from An-Najah curriculum.
                </p>
              </div>

              <div className={styles.specCard}>
                <div className={styles.specLabel}>COMPONENT</div>
                <LuBrain size={32} style={{ color: "#3B82F6", marginBottom: "0.5rem" }} />
                <div className={styles.specValue}>Simulation Engine</div>
                <p className={styles.specDescription}>
                  Custom circuit solver with support for DC, AC, and transient
                  analysis.
                </p>
              </div>
            </div>
          </section>

          {/* Project Log: Future */}
          <section className={styles.logEntry}>
            <div className={styles.logTimestamp}>ROADMAP</div>
            <h2 className={styles.logTitle}>Future Plans</h2>
            <div className={styles.logContent}>
              <ul className={styles.logList}>
                <li>Extend support to more courses across different years and specializations</li>
                <li>Open-source parts of the codebase for academic and educational use</li>
                <li>Enable future student cohorts to improve and maintain CircuitAI as their own projects</li>
              </ul>
            </div>
          </section>

          {/* CTA */}
          <section className={styles.ctaSection}>
            <div className={styles.ctaButtons}>
              <Link href="/authentication" className={styles.primaryButton}>
                [LAUNCH_CIRCUITAI]
              </Link>
              <Link href="/contact" className={styles.secondaryButton}>
                [CONTACT_US]
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
