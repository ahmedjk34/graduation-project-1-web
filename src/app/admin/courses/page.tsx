"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-courses.module.css";
import { LuPlus, LuX } from "react-icons/lu";
import { Course } from "@/types";

function getStatusDisplay(status: string) {
  switch (status) {
    case "active":
      return "Active";
    case "archived":
      return "Archived";
    case "draft":
      return "Draft";
    default:
      return status;
  }
}

export default function AdminCourses() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async function () {
      try {
        const response = await fetch("/api/admin/courses");
        const data = await response.json();

        if (response.status !== 200) {
          throw new Error("Failed to fetch courses data");
        }
        setCourses(data);
      } catch (error) {
        console.error("Error fetching courses:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div className={styles.headerContent}>
              <h1 className={styles.title}>Course Catalog</h1>
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className={styles.createButton}
              >
                {showCreateForm ? (
                  <>
                    <LuX size={18} />
                    <span>Cancel</span>
                  </>
                ) : (
                  <>
                    <LuPlus size={18} />
                    <span>Create course</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {showCreateForm && (
            <div className={styles.formCard}>
              <h3 className={styles.formTitle}>New Course</h3>
              <div className={styles.formContent}>
                <div className={styles.formRow}>
                  <div className={styles.formField}>
                    <label htmlFor="name" className={styles.label}>
                      Course Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Electrical Circuits I"
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="code" className={styles.label}>
                      Course Code
                    </label>
                    <input
                      id="code"
                      type="text"
                      placeholder="ECOM2301"
                      className={styles.input}
                    />
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formField}>
                    <label htmlFor="semester" className={styles.label}>
                      Semester
                    </label>
                    <input
                      id="semester"
                      type="text"
                      placeholder="Spring 2024"
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="instructor" className={styles.label}>
                      Instructor
                    </label>
                    <select id="instructor" className={styles.select}>
                      <option value="">Select instructor</option>
                      <option value="sarah">Dr. Sarah Ahmad</option>
                      <option value="mohammad">Dr. Mohammad Ali</option>
                    </select>
                  </div>
                </div>
                <div className={styles.formField}>
                  <label htmlFor="status" className={styles.label}>
                    Status
                  </label>
                  <select id="status" className={styles.select}>
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div className={styles.formActions}>
                  <button className={styles.button}>Create course</button>
                  <button
                    className={styles.buttonOutline}
                    onClick={() => setShowCreateForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeaderRow}>
                    <th className={styles.tableHeader}>Course Name</th>
                    <th className={styles.tableHeader}>Code</th>
                    <th className={styles.tableHeader}>Semester</th>
                    <th className={styles.tableHeader}>Instructor</th>
                    <th className={styles.tableHeader}>Status</th>
                    <th className={styles.tableHeader}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className={styles.tableCell}>
                        Loading...
                      </td>
                    </tr>
                  ) : courses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={styles.tableCell}>
                        No courses found
                      </td>
                    </tr>
                  ) : (
                    courses.map((course) => (
                      <tr key={course.id} className={styles.tableRow}>
                        <td className={styles.tableCell}>{course.name}</td>
                        <td className={`${styles.tableCell} ${styles.muted}`}>
                          {course.code}
                        </td>
                        <td className={`${styles.tableCell} ${styles.muted}`}>
                          {course.semester || "N/A"}
                        </td>
                        <td className={`${styles.tableCell} ${styles.muted}`}>
                          {course.instructor_name || "N/A"}
                        </td>
                        <td className={styles.tableCell}>
                          <span
                            className={`${styles.badge} ${
                              course.status === "active"
                                ? styles.badgeActive
                                : course.status === "archived"
                                ? styles.badgeArchived
                                : ""
                            }`}
                          >
                            {getStatusDisplay(course.status)}
                          </span>
                        </td>
                        <td className={styles.tableCell}>
                          <div className={styles.actionButtons}>
                            <button
                              className={`${styles.buttonSmall} ${styles.buttonOutline}`}
                            >
                              Edit
                            </button>
                            <button className={styles.buttonSmall}>
                              {course.status === "active"
                                ? "Archive"
                                : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
