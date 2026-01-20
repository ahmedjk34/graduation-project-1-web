"use client";

import Link from "next/link";
import { LuZap, LuMessageSquare, LuCode, LuCircuitBoard } from "react-icons/lu";
import styles from "@/styles/home.module.css";

export default function Home() {
  return (
    <div className={styles.homePage}>
      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <div className={styles.heroTag}>SYSTEM ONLINE</div>

            <h1 className={styles.mainHeading}>
              Wire It Up.
              <br />
              Watch It Run.
            </h1>

            <p className={styles.heroDescription}>
              Build circuits. Run simulations. Get instant feedback. Your
              digital workbench for learning electrical engineering, powered by
              AI that actually understands circuits.
            </p>

            <div className={styles.heroButtons}>
              <Link href="/simulator" className={styles.primaryButton}>
                LAUNCH WORKBENCH
              </Link>
              <a href="#ecosystem" className={styles.secondaryButton}>
                EXPLORE ECOSYSTEM
              </a>
            </div>
          </div>

          {/* Simulator Mockup */}
          <Link href="/simulator" className={styles.simulatorMockup}>
            <div className={styles.simulatorContainer}>
              <div className={styles.simulatorHeader}>
                <div
                  className={`${styles.simulatorTab} ${styles.simulatorTabActive}`}
                >
                  DIGITAL
                </div>
                <div className={styles.simulatorTab}>ELECTRICAL</div>
              </div>

              <div className={styles.simulatorCanvas}>
                <div className={styles.circuitGrid}>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className={styles.circuitComponent}>
                      <LuCircuitBoard size={24} style={{ color: "#3B82F6" }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="ecosystem" className={styles.featureSection}>
        <h2 className={styles.sectionTitle}>THE ECOSYSTEM</h2>
        <p className={styles.sectionSubtitle}>
          Everything you need to master circuit design
        </p>

        <div className={styles.featureGrid}>
          {/* The Workbench */}
          <div className={styles.featureCard}>
            <LuCircuitBoard className={styles.featureIcon} size={48} />
            <h3 className={styles.featureTitle}>THE WORKBENCH</h3>
            <p className={styles.featureDescription}>
              Interactive circuit simulator with drag-and-drop components. Build
              digital and electrical circuits, visualize voltages and currents
              in real-time, and export to professional tools.
            </p>
            <Link href="/simulator" className={styles.featureLink}>
              OPEN SIMULATOR →
            </Link>
          </div>

          {/* The Command Center */}
          <div className={styles.featureCard}>
            <LuCode className={styles.featureIcon} size={48} />
            <h3 className={styles.featureTitle}>THE COMMAND CENTER</h3>
            <p className={styles.featureDescription}>
              Powerful dashboards for students, instructors, and admins. Track
              progress, manage courses, analyze engagement, and control the
              entire platform from your mission control.
            </p>
            <Link href="/authentication" className={styles.featureLink}>
              VIEW DASHBOARDS →
            </Link>
          </div>

          {/* The Brain */}
          <div className={styles.featureCard}>
            <LuMessageSquare className={styles.featureIcon} size={48} />
            <h3 className={styles.featureTitle}>THE BRAIN</h3>
            <p className={styles.featureDescription}>
              Meet your AI co-pilot. Ask questions about circuits, get
              step-by-step explanations, debug your designs, and learn from an
              AI tutor trained on electrical engineering concepts.
            </p>
            <Link href="/authentication" className={styles.featureLink}>
              CHAT WITH AI →
            </Link>
          </div>
        </div>
      </section>

      {/* Dashboard Showcase */}
      <section className={styles.dashboardShowcase}>
        <h2 className={styles.sectionTitle}>COMMAND CENTERS</h2>
        <p className={styles.sectionSubtitle}>
          Tailored interfaces for every role
        </p>

        <div className={styles.dashboardGrid}>
          {/* Student Dashboard */}
          <div className={styles.dashboardCard}>
            <div
              className={`${styles.dashboardBadge} ${styles.dashboardBadgeStudent}`}
            >
              STUDENT
            </div>
            <h3 className={styles.dashboardTitle}>YOUR MISSION CONTROL</h3>
            <p className={styles.dashboardSubtitle}>
              Track your progress, manage assignments, view grades
            </p>
            <ul className={styles.dashboardFeatures}>
              <li className={styles.dashboardFeature}>Course dashboard</li>
              <li className={styles.dashboardFeature}>Assignment tracking</li>
              <li className={styles.dashboardFeature}>Grade analytics</li>
              <li className={styles.dashboardFeature}>Lab calendar</li>
            </ul>
          </div>

          {/* Instructor Dashboard */}
          <div className={styles.dashboardCard}>
            <div
              className={`${styles.dashboardBadge} ${styles.dashboardBadgeInstructor}`}
            >
              INSTRUCTOR
            </div>
            <h3 className={styles.dashboardTitle}>THE TOWER</h3>
            <p className={styles.dashboardSubtitle}>
              Manage courses, create assignments, analyze engagement
            </p>
            <ul className={styles.dashboardFeatures}>
              <li className={styles.dashboardFeature}>Course management</li>
              <li className={styles.dashboardFeature}>Student analytics</li>
              <li className={styles.dashboardFeature}>Auto-grading system</li>
              <li className={styles.dashboardFeature}>Quiz generation</li>
            </ul>
          </div>

          {/* Admin Dashboard */}
          <div className={styles.dashboardCard}>
            <div
              className={`${styles.dashboardBadge} ${styles.dashboardBadgeAdmin}`}
            >
              ADMIN
            </div>
            <h3 className={styles.dashboardTitle}>SYSTEM OPS</h3>
            <p className={styles.dashboardSubtitle}>
              Platform-wide analytics, user management, system control
            </p>
            <ul className={styles.dashboardFeatures}>
              <li className={styles.dashboardFeature}>Platform analytics</li>
              <li className={styles.dashboardFeature}>User management</li>
              <li className={styles.dashboardFeature}>Course administration</li>
              <li className={styles.dashboardFeature}>System monitoring</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <h2 className={styles.ctaTitle}>Ready to start building?</h2>
        <Link href="/simulator" className={styles.ctaButton}>
          LAUNCH SIMULATOR
        </Link>
      </section>
    </div>
  );
}
