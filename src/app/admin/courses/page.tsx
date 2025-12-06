"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-courses.module.css";
import dangerStyles from "@/components/modals/DangerModalBase.module.css";
import { LuPlus } from "react-icons/lu";
import { Course } from "@/types";
import {
  CreateCourseAdminModal,
  EditCourseAdminModal,
  DeleteCourseAdminModal,
} from "@/components/modals";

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
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  // ID of the course being edited - used to open/close the edit form
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  // ID of the course being deleted - used to open/close the delete modal
  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCourses = async () => {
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
  };

  useEffect(() => {
    fetchCourses();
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
                onClick={() => setIsCreateModalOpen(true)}
                className={styles.createButton}
              >
                <LuPlus size={18} />
                <span>Create course</span>
              </button>
            </div>
          </div>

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
                              onClick={() => setEditingCourseId(course.id)}
                            >
                              Edit
                            </button>
                            <button
                              className={`${styles.buttonSmall} ${dangerStyles.buttonDanger}`}
                              onClick={() => setDeletingCourseId(course.id)}
                            >
                              Delete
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

      <CreateCourseAdminModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          setIsCreateModalOpen(false);
          fetchCourses();
        }}
      />

      {/* Edit Course Modal */}
      <EditCourseAdminModal
        isOpen={!!editingCourseId}
        onClose={() => setEditingCourseId(null)}
        onSuccess={() => {
          setEditingCourseId(null);
          fetchCourses();
        }}
        course={
          editingCourseId
            ? courses.find((c) => c.id === editingCourseId) || null
            : null
        }
      />

      {/* Delete Course Modal */}
      <DeleteCourseAdminModal
        isOpen={!!deletingCourseId}
        onClose={() => setDeletingCourseId(null)}
        onSuccess={() => {
          setDeletingCourseId(null);
          fetchCourses();
        }}
        course={
          deletingCourseId
            ? courses.find((c) => c.id === deletingCourseId) || null
            : null
        }
      />
    </div>
  );
}
