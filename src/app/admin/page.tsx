"use client";

import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-dashboard.module.css";
import {
  LuBookOpen,
  LuUsers,
  LuActivity,
  LuChartBar,
  LuArrowRight,
} from "react-icons/lu";

export default function AdminDashboard() {
  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerContent}>
              <div>
                <h1 className={styles.title}>Admin Dashboard</h1>
                <p className={styles.subtitle}>
                  Manage your platform, users, and monitor system health
                </p>
              </div>
            </div>
          </header>

          <div className={styles.grid}>
            <Link
              href="/admin/users"
              className={`${styles.card} ${styles.cardUsers}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuUsers size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>Users</h2>
                  <p className={styles.cardDescription}>
                    Manage user accounts, roles, and permissions across the
                    platform
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>Manage users</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>

            <Link
              href="/admin/courses"
              className={`${styles.card} ${styles.cardCourses}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuBookOpen size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>Courses</h2>
                  <p className={styles.cardDescription}>
                    Oversee courses, assignments, and curriculum management
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>View courses</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>

            <Link
              href="/admin/system-health"
              className={`${styles.card} ${styles.cardHealth}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuActivity size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>System Health</h2>
                  <p className={styles.cardDescription}>
                    Monitor services, uptime, and system performance metrics
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>Check status</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>

            <Link
              href="/admin/analytics"
              className={`${styles.card} ${styles.cardAnalytics}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuChartBar size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>Analytics</h2>
                  <p className={styles.cardDescription}>
                    View platform usage, engagement metrics, and insights
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>View analytics</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
