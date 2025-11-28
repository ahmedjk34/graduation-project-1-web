"use client";

import Link from "next/link";
import {
  LuMessageSquare,
  LuZap,
  LuBookOpen,
  LuDownload,
  LuCheck,
} from "react-icons/lu";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/home.module.css";

export default function Home() {
  const scrollToHowItWorks = () => {
    document
      .getElementById("how-it-works")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={styles.homePage}>
      <Header />

      {/* Hero Section */}
      <section className={styles.contentSection}>
        <div className={styles.contentWrapper}>
          <div className={styles.heroLayout}>
            <div className={styles.heroTextContent}>
              <h1 className={styles.mainHeading}>
                AI-powered circuit lab for An-Najah students
              </h1>
              <p className={styles.heroDescription}>
                Learn circuits by building and simulating. Ask an AI tutor that
                actually understands electrical engineering. Practice before labs
                and exams.
              </p>
              <div className={styles.actionButtons}>
                <Link
                  href="/authentication"
                  className={`${styles.button} ${styles.buttonLarge} ${styles.actionButton}`}
                >
                  Start experimenting
                </Link>
                <button
                  onClick={scrollToHowItWorks}
                  className={`${styles.button} ${styles.buttonLarge} ${styles.buttonOutline} ${styles.actionButton}`}
                >
                  See how it works
                </button>
              </div>
            </div>

            <div className={`${styles.card} ${styles.demoCard}`}>
              <div className={styles.previewVisual}>
                <div className={styles.circuitPreviewGrid}>
                  <div
                    className={styles.circuitBar}
                    style={{ backgroundColor: "var(--primary)", opacity: 0.2 }}
                  />
                  <div
                    className={styles.circuitBar}
                    style={{ backgroundColor: "var(--primary)", opacity: 0.3 }}
                  />
                  <div
                    className={styles.circuitBar}
                    style={{ backgroundColor: "var(--primary)", opacity: 0.4 }}
                  />
                  <div
                    className={styles.circuitBar}
                    style={{ backgroundColor: "var(--primary)", opacity: 0.2 }}
                  />
                </div>
              </div>
              <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "var(--muted-foreground)",
                  }}
                >
                  Circuit canvas with voltage visualization
                </p>
              </div>
              <div className={`${styles.card} ${styles.messagePreview}`}>
                <p className={styles.messageText}>
                  The voltage at node A is 5V because R1 and R2 form a voltage
                  divider. Using the formula V = Vin × (R2/(R1+R2))...
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        className={`${styles.contentSection} ${styles.contentSectionHighlighted}`}
      >
        <div className={styles.contentWrapper}>
          <h2 className={styles.sectionHeading}>
            What CircuitAI helps you do
          </h2>

          <div className={styles.featuresLayout}>
            <div className={`${styles.card} ${styles.featureBox}`}>
              <LuMessageSquare className={styles.featureIcon} />
              <h3 className={styles.featureHeading}>AI Circuit Tutor</h3>
              <p className={styles.featureDescription}>
                Ask course-aligned questions about circuits, labs, and homework.
                Get step-by-step explanations instead of vague answers.
              </p>
              <ul className={styles.benefitsList}>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Domain-specific understanding
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Connected to course materials
                  </span>
                </li>
              </ul>
            </div>

            <div className={`${styles.card} ${styles.featureBox}`}>
              <LuZap className={styles.featureIcon} />
              <h3 className={styles.featureHeading}>
                Interactive Circuit Workspace
              </h3>
              <p className={styles.featureDescription}>
                Drag components, wire them together, and simulate in real-time.
                See voltages and currents visualized on your circuit.
              </p>
              <ul className={styles.benefitsList}>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Real-time simulation results
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Visual voltage and current display
                  </span>
                </li>
              </ul>
            </div>

            <div className={`${styles.card} ${styles.featureBox}`}>
              <LuBookOpen className={styles.featureIcon} />
              <h3 className={styles.featureHeading}>Course-Aware Learning</h3>
              <p className={styles.featureDescription}>
                Connect concepts from your course slides directly to working
                circuits. Use templates built from actual lab assignments.
              </p>
              <ul className={styles.benefitsList}>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Aligned with An-Najah curriculum
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Ready-to-use lab templates
                  </span>
                </li>
              </ul>
            </div>

            <div className={`${styles.card} ${styles.featureBox}`}>
              <LuDownload className={styles.featureIcon} />
              <h3 className={styles.featureHeading}>
                Export to Professional Tools
              </h3>
              <p className={styles.featureDescription}>
                Export your designs to LTspice, Multisim, or Proteus. Use the
                same designs in professional tools later.
              </p>
              <ul className={styles.benefitsList}>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Compatible with industry tools
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Seamless workflow transition
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className={styles.contentSection}>
        <div className={styles.contentWrapperNarrow}>
          <h2 className={styles.sectionHeading}>How it works</h2>

          <div className={styles.stepsList}>
            {[
              {
                num: 1,
                title: "Pick your course or start from a blank canvas",
                desc: "Choose from available courses or create a custom circuit from scratch.",
              },
              {
                num: 2,
                title: "Build or load a circuit that matches your problem",
                desc: "Drag components onto the canvas or use pre-built templates.",
              },
              {
                num: 3,
                title:
                  "Run simulations and see voltages, currents, and warnings",
                desc: "Get instant feedback with visual representations of circuit behavior.",
              },
              {
                num: 4,
                title: "Ask the AI tutor why the circuit behaves this way",
                desc: "Understand the theory behind what you're seeing in your simulation.",
              },
            ].map((step) => (
              <div key={step.num} className={styles.processStep}>
                <div className={styles.stepBadge}>{step.num}</div>
                <div>
                  <h3 className={styles.featureHeading}>{step.title}</h3>
                  <p className={styles.featureDescription}>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Students / For Professors Section */}
      <section
        className={`${styles.contentSection} ${styles.contentSectionHighlighted}`}
      >
        <div className={styles.contentWrapper}>
          <div className={styles.featuresLayout}>
            <div className={`${styles.card} ${styles.audienceCard}`}>
              <h2 className={styles.featureHeading}>For Students</h2>
              <p className={styles.audienceSubtitle}>Practice before labs</p>
              <ul
                className={styles.benefitsList}
                style={{ marginBottom: "2rem" }}
              >
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Test circuits before going into the lab
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Debug homework with circuit-aware AI help
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Understand where formulas come from
                  </span>
                </li>
              </ul>
              <Link
                href="/authentication"
                className={`${styles.button} ${styles.buttonFullWidth}`}
              >
                Open student dashboard
              </Link>
            </div>

            <div className={`${styles.card} ${styles.audienceCard}`}>
              <h2 className={styles.featureHeading}>For Professors</h2>
              <p className={styles.audienceSubtitle}>Align with your course</p>
              <ul
                className={styles.benefitsList}
                style={{ marginBottom: "2rem" }}
              >
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Create interactive assignments based on your syllabus
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    Share ready-to-use circuit templates with students
                  </span>
                </li>
                <li className={styles.benefitItem}>
                  <LuCheck className={styles.checkmark} />
                  <span className={styles.benefitText}>
                    See who is engaging with your material
                  </span>
                </li>
              </ul>
              <Link
                href="/authentication"
                className={`${styles.button} ${styles.buttonFullWidth}`}
              >
                Explore instructor tools
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Built at An-Najah Section */}
      <section className={styles.contentSection}>
        <div className={styles.contentWrapperNarrow}>
          <div className={`${styles.card} ${styles.universityCard}`}>
            <h2
              className={styles.sectionHeading}
              style={{ marginBottom: "1.5rem" }}
            >
              Built at An-Najah, for An-Najah
            </h2>
            <div className={styles.universityText}>
              <p>
                CircuitAI is a graduation project by An-Najah engineering students.
                It is tailored to the local curriculum and labs, ensuring that
                every feature addresses real challenges faced by students and
                instructors.
              </p>
              <p>
                Created by students who understand the frustrations of limited lab
                time, crowded equipment, and the gap between theory and practice. We
                built CircuitAI to help future cohorts learn circuits more
                effectively.
              </p>
              <p>
                It's used first as a pilot inside the university, with plans to
                expand and improve based on real student feedback and academic
                research.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section
        className={`${styles.contentSection} ${styles.contentSectionHighlighted}`}
      >
        <div className={styles.contentWrapperNarrow}>
          <div className={styles.ctaWrapper}>
            <h2 className={styles.sectionHeading}>Ready to try CircuitAI?</h2>
            <Link
              href="/authentication"
              className={`${styles.button} ${styles.buttonLarge} ${styles.actionButton}`}
            >
              Get started
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
