"use client";

import Link from "next/link";
import styles from "@/styles/admin-dashboard.module.css";
import {
  LuBookOpen,
  LuGraduationCap,
  LuChartBar,
  LuArrowRight,
  LuUserCog,
  LuBot,
} from "react-icons/lu";

export default function AdminDashboard() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerContent}>
              <div>
                <h1 className={styles.title}>Admin Dashboard</h1>
                <p className={styles.subtitle}>
                  Manage courses, students, teachers, and view platform
                  analytics
                </p>
              </div>
            </div>
          </header>

          <div className={styles.grid}>
            <Link
              href="/admin/students"
              className={`${styles.card} ${styles.cardStudents}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuGraduationCap size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>Students</h2>
                  <p className={styles.cardDescription}>
                    Manage student accounts, view enrollment, and track activity
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>Manage students</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>

            <Link
              href="/admin/teachers"
              className={`${styles.card} ${styles.cardTeachers}`}
            >
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuUserCog size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>Teachers</h2>
                  <p className={styles.cardDescription}>
                    Manage instructor accounts, courses, and teaching
                    assignments
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>Manage teachers</span>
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

            <Link href="/admin/ai" className={`${styles.card} ${styles.cardAi}`}>
              <div className={styles.cardGradient} />
              <div className={styles.cardContent}>
                <div className={styles.cardIconWrapper}>
                  <div className={styles.cardIcon}>
                    <LuBot size={32} />
                  </div>
                </div>
                <div className={styles.cardText}>
                  <h2 className={styles.cardTitle}>AI Management</h2>
                  <p className={styles.cardDescription}>
                    Monitor RAG performance, ingest knowledge, and review
                    unknown responses
                  </p>
                </div>
                <div className={styles.cardAction}>
                  <span className={styles.cardActionText}>Open AI console</span>
                  <LuArrowRight size={18} />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
