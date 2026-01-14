"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LuMail,
  LuLock,
  LuCpu,
  LuArrowRight,
  LuInfo,
  LuCheck,
} from "react-icons/lu";
import styles from "@/styles/authentication-page.module.css";
import {
  resetPasswordSchema,
  type ResetPasswordSchema,
} from "@/schema/resetPasswordSchema";
import axios from "axios";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");

  const token = searchParams.get("token");

  useEffect(() => {
    // Verify token on mount
    if (token) {
      verifyToken();
    } else {
      setError("Invalid reset link. Please request a new password reset.");
      setTokenValid(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await axios.get(
        `/api/authentication/reset-password?token=${token}`
      );
      if (response.data.payload && response.data.payload.email) {
        setUserEmail(response.data.payload.email);
        setTokenValid(true);
      } else {
        setError("Invalid reset token");
        setTokenValid(false);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || "Failed to verify reset token. Please try again.";
      setError(errorMessage);
      setTokenValid(false);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ResetPasswordSchema>({
    mode: "onSubmit",
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: {
      email: userEmail,
    },
  });

  // Update email field when userEmail is set
  useEffect(() => {
    if (userEmail) {
      reset({ email: userEmail });
    }
  }, [userEmail, reset]);

  const onSubmit = async (values: ResetPasswordSchema) => {
    try {
      setError("");
      setIsLoading(true);

      const response = await axios.patch("/api/authentication/reset-password", {
        email: values.email,
        password: values.password,
      });

      if (response.status !== 200) {
        throw new Error(response.data?.error || "Failed to reset password");
      }

      setSuccess("Password reset successfully! Redirecting to login...");
      setTimeout(() => {
        router.push("/authentication");
      }, 2000);
    } catch (err: any) {
      const errorMessage =
        err.message || "Failed to reset password. Please try again.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (tokenValid === null) {
    return (
      <div className={styles.authPageContainer}>
        <main className={styles.contentArea}>
          <div className={styles.contentWrapper}>
            <section className={styles.panel}>
              <div className={styles.sectionStack}>
                <div style={{ textAlign: "center", padding: "40px 0" }}>
                  <p className={styles.subText}>Verifying reset token...</p>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  if (tokenValid === false) {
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
              <div className={styles.sectionStack}>
                <div>
                  <h2 className={styles.sectionTitle}>Invalid Reset Link</h2>
                  <p className={styles.subText}>
                    This password reset link is invalid or has expired.
                  </p>
                </div>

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

                <button
                  type="button"
                  onClick={() => router.push("/authentication")}
                  className={`${styles.actionButton} ${styles.actionButtonBlock}`}
                >
                  Back to Login
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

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
            <form
              onSubmit={handleSubmit(onSubmit)}
              className={styles.sectionStack}
            >
              <div>
                <h2 className={styles.sectionTitle}>Reset Password</h2>
                <p className={styles.subText}>Enter your new password below.</p>
              </div>

              {error && (
                <div className={`${styles.inlinePanel} ${styles.errorSurface}`}>
                  <p className={styles.errorText}>
                    <LuInfo />
                    {error}
                  </p>
                </div>
              )}

              {success && (
                <div className={`${styles.inlinePanel} ${styles.infoSurface}`}>
                  <p className={styles.smallHeading}>
                    <LuCheck style={{ marginRight: "8px" }} />
                    {success}
                  </p>
                </div>
              )}

              <div className={styles.groupStack}>
                <div className={styles.fieldStack}>
                  <label htmlFor="reset-email" className={styles.fieldLabel}>
                    Email
                  </label>
                  <div className={styles.inputGroup}>
                    <LuMail className={styles.inputIcon} />
                    <input
                      id="reset-email"
                      type="email"
                      placeholder="your.email@najah.edu"
                      {...register("email")}
                      className={styles.textInput}
                      disabled
                    />
                  </div>
                  {errors.email && (
                    <p
                      className={`${styles.helperText} ${styles.errorHelperText}`}
                    >
                      <LuInfo size={12} />
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className={styles.fieldStack}>
                  <label htmlFor="reset-password" className={styles.fieldLabel}>
                    New Password
                  </label>
                  <div className={styles.inputGroup}>
                    <LuLock className={styles.inputIcon} />
                    <input
                      id="reset-password"
                      type="password"
                      placeholder="Enter your new password"
                      {...register("password")}
                      className={styles.textInput}
                    />
                  </div>
                  {errors.password && (
                    <p
                      className={`${styles.helperText} ${styles.errorHelperText}`}
                    >
                      <LuInfo size={12} />
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <div className={styles.fieldStack}>
                  <label htmlFor="reset-confirm" className={styles.fieldLabel}>
                    Confirm New Password
                  </label>
                  <div className={styles.inputGroup}>
                    <LuLock className={styles.inputIcon} />
                    <input
                      id="reset-confirm"
                      type="password"
                      placeholder="Confirm your new password"
                      {...register("confirm")}
                      className={styles.textInput}
                    />
                  </div>
                  {errors.confirm && (
                    <p
                      className={`${styles.helperText} ${styles.errorHelperText}`}
                    >
                      <LuInfo size={12} />
                      {errors.confirm.message}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isLoading}
                className={`${styles.actionButton} ${styles.actionButtonBlock}`}
              >
                {isSubmitting || isLoading ? (
                  "Resetting password..."
                ) : (
                  <>
                    Reset Password{" "}
                    <LuArrowRight className={styles.buttonIcon} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => router.push("/authentication")}
                className={styles.linkLikeButton}
              >
                Back to Login
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
