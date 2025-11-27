"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/contact.module.css";

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 5000);
  };

  return (
    <div className={styles.contactPage}>
      <Header />

      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          <div className={`${styles.card} ${styles.contactFormCard}`}>
            {/* Left Column - Form */}
            <div className={styles.formColumn}>
              <h1 className={styles.pageTitle}>Contact us</h1>
              <p className={styles.introText}>
                Questions, feedback, or interested in using CircuitAI in your
                course? Send us a message.
              </p>

              {submitted ? (
                <div className={styles.successMessage}>
                  <p className={styles.successMessageText}>
                    Thanks! We'll get back to you soon.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className={styles.contactForm}>
                  <div className={styles.formField}>
                    <label htmlFor="name" className={styles.label}>
                      Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Your full name"
                      required
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="email" className={styles.label}>
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder="your.email@najah.edu"
                      required
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="role" className={styles.label}>
                      Role
                    </label>
                    <div className={styles.selectWrapper}>
                      <select
                        id="role"
                        required
                        defaultValue=""
                        className={styles.select}
                      >
                        <option value="" disabled>
                          Select your role
                        </option>
                        <option value="student">Student</option>
                        <option value="professor">Professor</option>
                        <option value="admin">Admin</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="message" className={styles.label}>
                      Message
                    </label>
                    <textarea
                      id="message"
                      placeholder="Tell us what you're thinking..."
                      rows={6}
                      required
                      style={{ resize: "none" }}
                      className={styles.textarea}
                    />
                  </div>

                  <button
                    type="submit"
                    className={`${styles.button} ${styles.buttonFullWidth}`}
                  >
                    Send message
                  </button>
                </form>
              )}
            </div>

            {/* Right Column - Info */}
            <div className={styles.infoColumn}>
              <div className={styles.infoContent}>
                <div>
                  <h3 className={styles.infoHeading}>We're students too</h3>
                  <p className={styles.infoDescription}>
                    We are students balancing coursework and project deadlines. We
                    might take a bit of time to reply, but we read every message
                    and appreciate your feedback.
                  </p>
                </div>

                <div className={styles.sectionDivider}>
                  <p className={styles.universityName}>
                    An-Najah National University
                  </p>
                  <p className={styles.departmentName}>
                    Electrical and Computer Engineering Department
                  </p>
                </div>

                <div className={styles.quoteWrapper}>
                  <p className={styles.quoteText}>
                    "Building tools that help students learn better is what
                    engineering is all about."
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

