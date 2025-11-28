"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  LuMail,
  LuLock,
  LuUser,
  LuGraduationCap,
  LuCpu,
  LuArrowRight,
  LuInfo,
} from "react-icons/lu";
import styles from "@/styles/authentication-page.module.css";
import {
  loginSchema,
  signupSchema,
  type LoginSchema,
  type SignupSchema,
} from "@/schema/authSchemas";

export default function AuthenticationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // This is purely for oAuth, since it uses callbacks to display errors
  useEffect(() => {
    const errorParam = searchParams.get("error");
    const successParam = searchParams.get("success");

    if (errorParam) {
      setError(
        errorParam === "missing_code"
          ? "Missing authentication code. Please try again."
          : errorParam === "auth_failed"
          ? "Authentication failed. Please try again."
          : "An error occurred during authentication."
      );
      // Clear URL params
      router.replace("/authentication");
    }

    if (successParam) {
      setSuccess("Authentication successful! Redirecting...");
      // TODO: Redirect to appropriate page based on user role
      setTimeout(() => {
        router.push("/");
      }, 1500);
    }
  }, [searchParams, router]);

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
    try {
      setError("");
      const response = await axios.post("/api/authentication/login/email", {
        email: values.email,
        password: values.password,
      });

      if (response.data) {
        setSuccess("Login successful! Redirecting...");
        // TODO: Redirect to appropriate page based on user role
        setTimeout(() => {
          router.push("/");
        }, 1500);
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error || "Failed to log in. Please try again.";
      setError(errorMessage);
    }
  };

  const onSignup = async (values: SignupSchema) => {
    try {
      setError("");
      const response = await axios.post("/api/authentication/signup/email", {
        fullName: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      });

      if (response.data) {
        setSuccess("Account created successfully! Redirecting...");
        resetSignup();
        // TODO: Redirect to appropriate page based on user role
        setTimeout(() => {
          router.push("/");
        }, 1500);
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        "Failed to create account. Please try again.";
      setError(errorMessage);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setError("");
      const response = await axios.post("/api/authentication/login/google");
      if (response.data?.url) {
        window.location.href = response.data.url;
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        "Failed to initiate Google login. Please try again.";
      setError(errorMessage);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      setError("");
      const response = await axios.post("/api/authentication/signup/google");
      if (response.data?.url) {
        window.location.href = response.data.url;
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        "Failed to initiate Google signup. Please try again.";
      setError(errorMessage);
    }
  };

  return (
    <div className={styles.authPageContainer}>
      <main className={styles.contentArea}>
        <div className={styles.contentWrapper}>
          <div className={styles.headerSection}>
            <LuCpu className={styles.brandIcon} />
            <h1 className={styles.brandTitle}>CircuitAI</h1>
            <p className={styles.brandSubtitle}>
              Intelligent Circuit Simulation & Analysis
            </p>
          </div>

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
                          <div className={styles.inputGroup}>
                            <LuMail className={styles.inputIcon} />
                            <input
                              id="reset-email"
                              type="email"
                              placeholder="your.email@najah.edu"
                              required
                              className={styles.textInput}
                            />
                          </div>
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
                          <p className={styles.errorText}>
                            <LuInfo />
                            {error}
                          </p>
                        </div>
                      )}
                      {success && (
                        <div
                          className={`${styles.inlinePanel} ${styles.infoSurface}`}
                        >
                          <p className={styles.smallHeading}>{success}</p>
                        </div>
                      )}

                      <div className={styles.groupStack}>
                        <div className={styles.fieldStack}>
                          <label
                            htmlFor="login-email"
                            className={styles.fieldLabel}
                          >
                            Email
                          </label>
                          <div className={styles.inputGroup}>
                            <LuMail className={styles.inputIcon} />
                            <input
                              id="login-email"
                              type="email"
                              placeholder="your.email@najah.edu"
                              {...registerLogin("email")}
                              className={styles.textInput}
                            />
                          </div>
                          {loginErrors.email && (
                            <p
                              className={`${styles.helperText} ${styles.errorHelperText}`}
                            >
                              <LuInfo size={12} />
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
                          <div className={styles.inputGroup}>
                            <LuLock className={styles.inputIcon} />
                            <input
                              id="login-password"
                              type="password"
                              {...registerLogin("password")}
                              className={styles.textInput}
                            />
                          </div>
                          {loginErrors.password && (
                            <p
                              className={`${styles.helperText} ${styles.errorHelperText}`}
                            >
                              <LuInfo size={12} />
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
                        {isLoginSubmitting ? (
                          "Logging in..."
                        ) : (
                          <>
                            Log in{" "}
                            <LuArrowRight className={styles.buttonIcon} />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className={styles.linkLikeButton}
                      >
                        Forgot password?
                      </button>

                      <div className={styles.divider}>
                        <span>Or continue with</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isLoginSubmitting}
                        className={`${styles.actionButton} ${styles.actionButtonBlock} ${styles.actionButtonSecondary}`}
                      >
                        <img
                          src="https://www.google.com/favicon.ico"
                          alt=""
                          width="20"
                          height="20"
                          style={{ marginRight: "8px", opacity: 0.8 }}
                        />
                        Google
                      </button>

                      <div
                        className={`${styles.inlinePanel} ${styles.infoSurface}`}
                        style={{ marginTop: "16px" }}
                      >
                        <p className={styles.smallHeading}>
                          <LuInfo className={styles.buttonIcon} /> Test accounts
                        </p>
                        <ul className={styles.hintList}>
                          <li>Student: ahmed@najah.edu</li>
                          <li>Professor: sarah@najah.edu</li>
                          <li>Admin: admin@najah.edu</li>
                          <li className={styles.hintNote}>
                            Any password works
                          </li>
                        </ul>
                      </div>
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
                    {error && (
                      <div
                        className={`${styles.inlinePanel} ${styles.errorSurface}`}
                      >
                        <p className={styles.errorText}>
                          <LuInfo />
                          {error}
                        </p>
                      </div>
                    )}
                    {success && (
                      <div
                        className={`${styles.inlinePanel} ${styles.infoSurface}`}
                      >
                        <p className={styles.smallHeading}>{success}</p>
                      </div>
                    )}
                    <div className={styles.groupStack}>
                      <div className={styles.fieldStack}>
                        <label
                          htmlFor="signup-name"
                          className={styles.fieldLabel}
                        >
                          Full name
                        </label>
                        <div className={styles.inputGroup}>
                          <LuUser className={styles.inputIcon} />
                          <input
                            id="signup-name"
                            placeholder="Ahmed Gharib"
                            {...registerSignup("name")}
                            className={styles.textInput}
                          />
                        </div>
                        {signupErrors.name && (
                          <p
                            className={`${styles.helperText} ${styles.errorHelperText}`}
                          >
                            <LuInfo size={12} />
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
                        <div className={styles.inputGroup}>
                          <LuMail className={styles.inputIcon} />
                          <input
                            id="signup-email"
                            type="email"
                            placeholder="your.email@najah.edu"
                            {...registerSignup("email")}
                            className={styles.textInput}
                          />
                        </div>
                        <p className={styles.helperText}>
                          Use your An-Najah email if possible
                        </p>
                        {signupErrors.email && (
                          <p
                            className={`${styles.helperText} ${styles.errorHelperText}`}
                          >
                            <LuInfo size={12} />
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
                        <div className={styles.inputGroup}>
                          <LuGraduationCap className={styles.inputIcon} />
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
                        </div>
                        {signupErrors.role && (
                          <p
                            className={`${styles.helperText} ${styles.errorHelperText}`}
                          >
                            <LuInfo size={12} />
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
                        <div className={styles.inputGroup}>
                          <LuLock className={styles.inputIcon} />
                          <input
                            id="signup-password"
                            type="password"
                            {...registerSignup("password")}
                            className={styles.textInput}
                          />
                        </div>
                        {signupErrors.password && (
                          <p
                            className={`${styles.helperText} ${styles.errorHelperText}`}
                          >
                            <LuInfo size={12} />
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
                        <div className={styles.inputGroup}>
                          <LuLock className={styles.inputIcon} />
                          <input
                            id="signup-confirm"
                            type="password"
                            {...registerSignup("confirm")}
                            className={styles.textInput}
                          />
                        </div>
                        {signupErrors.confirm && (
                          <p
                            className={`${styles.helperText} ${styles.errorHelperText}`}
                          >
                            <LuInfo size={12} />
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
                      {isSignupSubmitting ? (
                        "Creating account..."
                      ) : (
                        <>
                          Create account{" "}
                          <LuArrowRight className={styles.buttonIcon} />
                        </>
                      )}
                    </button>

                    <div className={styles.divider}>
                      <span>Or sign up with</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleSignup}
                      disabled={isSignupSubmitting}
                      className={`${styles.actionButton} ${styles.actionButtonBlock} ${styles.actionButtonSecondary}`}
                    >
                      <img
                        src="https://www.google.com/favicon.ico"
                        alt=""
                        width="20"
                        height="20"
                        style={{ marginRight: "8px", opacity: 0.8 }}
                      />
                      Google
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
