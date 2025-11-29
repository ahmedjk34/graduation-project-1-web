"use client";

import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-dashboard.module.css";
import {
  LuBookOpen,
  LuBell,
  LuActivity,
  LuUsers,
  LuArrowRight,
  LuGrip,
} from "react-icons/lu";
import axios from "axios";
import { useEffect, useState } from "react";
import { ActivityLogEntry, Assignment, Course } from "@/types";

type DashboardData = {
  activeCourses: Course[];
  assignments: Assignment[];
  activities: ActivityLogEntry[];
};

export default function InstructorDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  //static for now, will be dynamic after changing auth system
  const instructorId = "4db83b82-a4dc-4f36-8542-39295d6fbc5d";

  // Use API data or fallback to empty arrays
  const courses = dashboardData?.activeCourses ?? [];
  const assignments = dashboardData?.assignments ?? [];
  const activity = dashboardData?.activities ?? [];

  useEffect(() => {
    (async function () {
      try {
        const response = await axios.get("/api/instructor/dashboard", {
          headers: {
            "Content-Type": "application/json",
          },
          params: { instructorId },
        });
        // Axios puts data in response.data
        const data = response.data;

        if (response.status !== 200) {
          throw new Error("Failed to fetch dashboard data");
        }
        setDashboardData(data);
        console.log("Dashboard data:", data);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      }
    })();
  }, []);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div className={styles.headerIconBox}>
              <LuGrip size={24} />
            </div>
            <div>
              <h1 className={styles.title}>Instructor Dashboard</h1>
              <p className={styles.subtitle}>
                Welcome back, Professor. Here's what's happening today.
              </p>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Courses Card */}
            <div className={`${styles.card} ${styles.courseCard}`}>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderLeft}>
                  <LuBookOpen className={styles.cardIcon} size={20} />
                  <h2 className={styles.cardTitle}>Active Courses</h2>
                </div>
                <Link href="/instructor/courses" className={styles.viewAllLink}>
                  View all
                </Link>
              </div>
              <div className={styles.courseList}>
                {courses.map((course) => (
                  <div key={course.id} className={styles.courseItem}>
                    <div
                      className={styles.courseBanner}
                      style={{ backgroundColor: "var(--primary)" }}
                    />
                    <div className={styles.courseContent}>
                      <div className={styles.courseInfo}>
                        <h3 className={styles.courseName}>{course.name}</h3>
                        <p className={styles.courseCode}>{course.code}</p>
                      </div>
                      {/* You may want to fetch student count separately */}
                      <div className={styles.courseMeta}>
                        <div className={styles.metaItem}>
                          <LuUsers size={14} />
                          <span>students</span>
                        </div>
                      </div>
                      <Link
                        href={`/instructor/courses/${course.id}`}
                        className={styles.courseButton}
                      >
                        Manage Course <LuArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Assignments Card */}
            <div className={`${styles.card} ${styles.assignmentsCard}`}>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderLeft}>
                  <LuBell
                    className={`${styles.cardIcon} ${styles.iconAlert}`}
                    size={20}
                  />
                  <h2 className={styles.cardTitle}>Needs Review</h2>
                </div>
              </div>
              <div className={styles.assignmentsList}>
                {assignments.map((assignment) => (
                  <Link
                    key={assignment.id}
                    href={`/instructor/courses/${assignment.course_id}/assignments/${assignment.id}`}
                    className={styles.assignmentItem}
                  >
                    <div className={styles.assignmentContent}>
                      <p className={styles.assignmentName}>
                        {assignment.title}
                      </p>
                      <p className={styles.assignmentCourse}>
                        {courses.find((c) => c.id === assignment.course_id)
                          ?.code ?? assignment.course_id}
                      </p>
                      <div className={styles.assignmentMeta}>
                        <span className={styles.dueBadge}>
                          {assignment.due_date
                            ? new Date(assignment.due_date).toLocaleDateString()
                            : "No due date"}
                        </span>
                      </div>
                    </div>
                    {/* You may want to fetch ungraded count separately */}
                  </Link>
                ))}
                {assignments.length === 0 && (
                  <p className={styles.emptyState}>No pending assignments.</p>
                )}
              </div>
            </div>

            {/* Activity Card */}
            <div className={`${styles.card} ${styles.activityCard}`}>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderLeft}>
                  <LuActivity
                    className={`${styles.cardIcon} ${styles.iconActivity}`}
                    size={20}
                  />
                  <h2 className={styles.cardTitle}>Recent Activity</h2>
                </div>
              </div>
              <div className={styles.activityList}>
                {activity.map((item, idx) => (
                  <div key={idx} className={styles.activityItem}>
                    <div className={styles.timelineLine} />
                    <div className={styles.timelineDot} />
                    <div className={styles.activityContent}>
                      <p className={styles.activityText}>{item.description}</p>
                      <p className={styles.activityTime}>
                        {item.created_at
                          ? new Date(item.created_at).toLocaleTimeString()
                          : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
