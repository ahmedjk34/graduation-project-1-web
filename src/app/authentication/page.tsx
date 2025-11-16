"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import styles from "@/styles/authentication-page.module.css";
import {
  loginSchema,
  signupSchema,
  type LoginSchema,
  type SignupSchema,
} from "@/schema/authSchemas";

export default function AuthenticationPage() {
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [error, setError] = useState("");

  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors, isSubmitting: isLoginSubmitting },
    reset: resetLogin,
  } = useForm<LoginSchema>({
    mode: "onSubmit",
    resolver: yupResolver(loginSchema),
  });

  const {
    register: registerSignup,
    handleSubmit: handleSignupSubmit,
    formState: { errors: signupErrors, isSubmitting: isSignupSubmitting },
    reset: resetSignup,
  } = useForm<SignupSchema>({
    mode: "onSubmit",
    resolver: yupResolver(signupSchema),
  });

  const onLogin = async (values: LoginSchema) => {
    // PLACEHOLDER
    await new Promise((r) => setTimeout(r, 400));
    resetLogin();
  };

  const onSignup = async (values: SignupSchema) => {
    // PLACEHOLDER
    await new Promise((r) => setTimeout(r, 400));
    resetSignup();
  };

  return (
    <div className={styles.authPageContainer}>
      <main className={styles.contentArea}>
        <div className={styles.contentWrapper}>
          <section className={styles.panel}>
            <div className={styles.tabRoot}>
              {!showForgotPassword && (
                <div className={styles.tabHeader}>
                  <button
                    type="button"
                    className={`${styles.toggleButton} ${
                      activeTab === "login" ? styles.toggleButtonActive : ""
                    }`}
                    onClick={() => {
                      setActiveTab("login");
                      setShowForgotPassword(false);
                      setError("");
                    }}
                    aria-pressed={activeTab === "login"}
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    className={`${styles.toggleButton} ${
                      activeTab === "signup" ? styles.toggleButtonActive : ""
                    }`}
                    onClick={() => {
                      setActiveTab("signup");
                      setShowForgotPassword(false);
                      setError("");
                    }}
                    aria-pressed={activeTab === "signup"}
                  >
                    Create account
                  </button>
                </div>
              )}

              {activeTab === "login" && (
                <div className={styles.tabPanel}>
                  {showForgotPassword ? (
                    <div className={styles.sectionStack}>
                      <div>
                        <h2 className={styles.sectionTitle}>Reset password</h2>
                        <p className={styles.subText}>
                          Enter your email and we'll send you a reset link.
                        </p>
                      </div>
                      <form
                        className={styles.groupStack}
                        onSubmit={(e) => e.preventDefault()}
                      >
                        <div className={styles.fieldStack}>
                          <label
                            htmlFor="reset-email"
                            className={styles.fieldLabel}
                          >
                            Email
                          </label>
                          <input
                            id="reset-email"
                            type="email"
                            placeholder="your.email@najah.edu"
                            required
                            className={styles.textInput}
                          />
                        </div>
                        <div className={styles.actions}>
                          <button type="submit" className={styles.actionButton}>
                            Send reset link
                          </button>
                          <button
                            type="button"
                            className={styles.toggleButton}
                            onClick={() => setShowForgotPassword(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleLoginSubmit(onLogin)}
                      className={styles.sectionStack}
                    >
                      {error && (
                        <div
                          className={`${styles.inlinePanel} ${styles.errorSurface}`}
                        >
                          <p className={styles.errorText}>{error}</p>
                        </div>
                      )}
                      <div
                        className={`${styles.inlinePanel} ${styles.infoSurface}`}
                      >
                        <p className={styles.smallHeading}>Test accounts:</p>
                        <ul className={styles.hintList}>
                          <li>Student: ahmed@najah.edu</li>
                          <li>Professor: sarah@najah.edu</li>
                          <li>Admin: admin@najah.edu</li>
                          <li className={styles.hintNote}>
                            Any password works
                          </li>
                        </ul>
                      </div>
                      <div className={styles.groupStack}>
                        <div className={styles.fieldStack}>
                          <label
                            htmlFor="login-email"
                            className={styles.fieldLabel}
                          >
                            Email
                          </label>
                          <input
                            id="login-email"
                            type="email"
                            placeholder="your.email@najah.edu"
                            {...registerLogin("email")}
                            className={styles.textInput}
                          />
                          {loginErrors.email && (
                            <p className={styles.helperText}>
                              {loginErrors.email.message}
                            </p>
                          )}
                        </div>
                        <div className={styles.fieldStack}>
                          <label
                            htmlFor="login-password"
                            className={styles.fieldLabel}
                          >
                            Password
                          </label>
                          <input
                            id="login-password"
                            type="password"
                            {...registerLogin("password")}
                            className={styles.textInput}
                          />
                          {loginErrors.password && (
                            <p className={styles.helperText}>
                              {loginErrors.password.message}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={isLoginSubmitting}
                        className={`${styles.actionButton} ${styles.actionButtonBlock}`}
                      >
                        {isLoginSubmitting ? "Logging in..." : "Log in"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className={styles.linkLikeButton}
                      >
                        Forgot password?
                      </button>
                    </form>
                  )}
                </div>
              )}

              {activeTab === "signup" && (
                <div className={styles.tabPanel}>
                  <form
                    onSubmit={handleSignupSubmit(onSignup)}
                    className={styles.sectionStack}
                  >
                    <div className={styles.groupStack}>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-name"
                          className={styles.fieldLabel}
                        >
                          Full name
                        </label>
                        <input
                          id="signup-name"
                          placeholder="Ahmed Gharib"
                          {...registerSignup("name")}
                          className={styles.textInput}
                        />
                        {signupErrors.name && (
                          <p className={styles.helperText}>
                            {signupErrors.name.message}
                          </p>
                        )}
                      </div>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-email"
                          className={styles.fieldLabel}
                        >
                          University email
                        </label>
                        <input
                          id="signup-email"
                          type="email"
                          placeholder="your.email@najah.edu"
                          {...registerSignup("email")}
                          className={styles.textInput}
                        />
                        <p className={styles.helperText}>
                          Use your An-Najah email if possible
                        </p>
                        {signupErrors.email && (
                          <p className={styles.helperText}>
                            {signupErrors.email.message}
                          </p>
                        )}
                      </div>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-role"
                          className={styles.fieldLabel}
                        >
                          Role
                        </label>
                        <select
                          id="signup-role"
                          {...registerSignup("role")}
                          className={styles.selectInput}
                        >
                          <option value="" disabled>
                            Select your role
                          </option>
                          <option value="student">Student</option>
                          <option value="professor">Professor</option>
                        </select>
                        {signupErrors.role && (
                          <p className={styles.helperText}>
                            {signupErrors.role.message}
                          </p>
                        )}
                      </div>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-password"
                          className={styles.fieldLabel}
                        >
                          Password
                        </label>
                        <input
                          id="signup-password"
                          type="password"
                          {...registerSignup("password")}
                          className={styles.textInput}
                        />
                        {signupErrors.password && (
                          <p className={styles.helperText}>
                            {signupErrors.password.message}
                          </p>
                        )}
                      </div>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-confirm"
                          className={styles.fieldLabel}
                        >
                          Confirm password
                        </label>
                        <input
                          id="signup-confirm"
                          type="password"
                          {...registerSignup("confirm")}
                          className={styles.textInput}
                        />
                        {signupErrors.confirm && (
                          <p className={styles.helperText}>
                            {signupErrors.confirm.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isSignupSubmitting}
                      className={`${styles.actionButton} ${styles.actionButtonBlock}`}
                    >
                      {isSignupSubmitting
                        ? "Creating account..."
                        : "Create account"}
                    </button>
                  </form>
                </div>
              )}
            </div>

            <div className={`${styles.inlinePanel} ${styles.footnoteSurface}`}>
              <p className={styles.footerNote}>
                CircuitAI is currently available to An-Najah engineering
                students and instructors as a graduation project.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
