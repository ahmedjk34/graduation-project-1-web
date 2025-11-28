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

export default function InstructorDashboard() {
  //ai generated dummy data
  const courses = [
    {
      id: "ecom2301",
      name: "Electrical Circuits I",
      code: "ECOM2301",
      students: 45,
      color: "var(--primary)",
    },
    {
      id: "ecom3301",
      name: "Electronics I",
      code: "ECOM3301",
      students: 38,
      color: "var(--accent)",
    },
  ];

  const assignments = [
    {
      id: "1",
      name: "Lab 2: RC Circuit Analysis",
      course: "ECOM2301",
      ungraded: 12,
      due: "2 days ago",
    },
    {
      id: "2",
      name: "Homework 3: Diode Circuits",
      course: "ECOM3301",
      ungraded: 8,
      due: "Yesterday",
    },
  ];

  const activity = [
    {
      text: "Ahmed Mohammed submitted Assignment 2",
      time: "2h ago",
      type: "submission",
    },
    {
      text: "Fatima Ali used your 'RC Circuit' template",
      time: "4h ago",
      type: "usage",
    },
    {
      text: "15 students completed Module 4",
      time: "5h ago",
      type: "milestone",
    },
  ];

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
                      style={{ backgroundColor: course.color }}
                    />
                    <div className={styles.courseContent}>
                      <div className={styles.courseInfo}>
                        <h3 className={styles.courseName}>{course.name}</h3>
                        <p className={styles.courseCode}>{course.code}</p>
                      </div>
                      <div className={styles.courseMeta}>
                        <div className={styles.metaItem}>
                          <LuUsers size={14} />
                          <span>{course.students} students</span>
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
                    href={`/instructor/courses/${assignment.course.toLowerCase()}/assignments/${
                      assignment.id
                    }`}
                    className={styles.assignmentItem}
                  >
                    <div className={styles.assignmentContent}>
                      <p className={styles.assignmentName}>{assignment.name}</p>
                      <p className={styles.assignmentCourse}>
                        {assignment.course}
                      </p>
                      <div className={styles.assignmentMeta}>
                        <span className={styles.dueBadge}>
                          {assignment.due}
                        </span>
                      </div>
                    </div>
                    <div className={styles.ungradedBadge}>
                      <span className={styles.ungradedCount}>
                        {assignment.ungraded}
                      </span>
                      <span className={styles.ungradedLabel}>ungraded</span>
                    </div>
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
                      <p className={styles.activityText}>{item.text}</p>
                      <p className={styles.activityTime}>{item.time}</p>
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
