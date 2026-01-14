"use client";

import { useState } from "react";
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

      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          <div className={styles.terminalContainer}>
            {/* Terminal Header */}
            <div className={styles.terminalHeader}>
              <div className={styles.terminalTitle}>
                CONTACT_SYSTEM
              </div>
              <div className={styles.terminalStatus}>
                <div className={styles.statusDot}></div>
                <span className={styles.statusText}>ONLINE</span>
              </div>
            </div>

            {/* Terminal Body */}
            <div className={styles.terminalBody}>
              {/* Form Column */}
              <div className={styles.formColumn}>
                <div className={styles.formHeader}>
                  <h1 className={styles.pageTitle}>SUBMIT_TICKET</h1>
                  <p className={styles.introText}>
                    Questions, feedback, or interested in using CircuitAI in your
                    course? Send us a message.
                  </p>
                </div>

                {submitted ? (
                  <div className={styles.successMessage}>
                    <p className={styles.successMessageText}>
                      MESSAGE_RECEIVED. We'll get back to you soon.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className={styles.contactForm}>
                    <div className={styles.formField}>
                      <label htmlFor="name" className={styles.label}>
                        NAME
                      </label>
                      <input
                        id="name"
                        type="text"
                        placeholder="your.full.name"
                        required
                        className={styles.input}
                      />
                    </div>

                    <div className={styles.formField}>
                      <label htmlFor="email" className={styles.label}>
                        EMAIL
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
                        ROLE
                      </label>
                      <div className={styles.selectWrapper}>
                        <select
                          id="role"
                          required
                          defaultValue=""
                          className={styles.select}
                        >
                          <option value="" disabled>
                            SELECT_ROLE
                          </option>
                          <option value="student">STUDENT</option>
                          <option value="professor">PROFESSOR</option>
                          <option value="admin">ADMIN</option>
                          <option value="other">OTHER</option>
                        </select>
                      </div>
                    </div>

                    <div className={styles.formField}>
                      <label htmlFor="message" className={styles.label}>
                        MESSAGE
                      </label>
                      <textarea
                        id="message"
                        placeholder="Enter your message here..."
                        rows={6}
                        required
                        className={styles.textarea}
                      />
                    </div>

                    <button type="submit" className={styles.transmitButton}>
                      TRANSMIT
                    </button>
                  </form>
                )}
              </div>

              {/* Info Column */}
              <div className={styles.infoColumn}>
                <div className={styles.infoContent}>
                  <div className={styles.infoSection}>
                    <h3 className={styles.infoHeading}>NOTE</h3>
                    <p className={styles.infoDescription}>
                      We are students balancing coursework and project deadlines.
                      We might take a bit of time to reply, but we read every
                      message and appreciate your feedback.
                    </p>
                  </div>

                  <div className={styles.sectionDivider}>
                    <p className={styles.universityName}>
                      AN_NAJAH_NATIONAL_UNIVERSITY
                    </p>
                    <p className={styles.departmentName}>
                      Electrical and Computer Engineering Department
                    </p>
                  </div>

                  <div className={styles.quoteWrapper}>
                    <p className={styles.quoteText}>
                      Building tools that help students learn better is what
                      engineering is all about.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
