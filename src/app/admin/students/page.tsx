"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-users.module.css";
import { LuSearch, LuX, LuGraduationCap } from "react-icons/lu";
import { Profile } from "@/types";
import { CreateStudentAdminModal } from "@/components/modals";

// Placeholder workaround: Status based on last_active field
function getStatusDisplay(
  lastActive: string | null
): "Active" | "Recently Active" | "Inactive" {
  if (!lastActive) return "Inactive";

  const lastActiveDate = new Date(lastActive);
  const now = new Date();
  const hoursSinceActive =
    (now.getTime() - lastActiveDate.getTime()) / (1000 * 60 * 60);

  if (hoursSinceActive < 1) return "Active";
  if (hoursSinceActive < 3) return "Recently Active";
  return "Inactive";
}

export default function AdminStudents() {
  const [search, setSearch] = useState("");
  // ID of the student being edited - used to open/close the edit form
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  // State for create modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [students, setStudents] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStudents = async () => {
    try {
      const response = await fetch("/api/admin/students");
      const data = await response.json();

      if (response.status !== 200) {
        throw new Error("Failed to fetch students data");
      }
      setStudents(data);
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const filteredStudents = students.filter(
    (student) =>
      student.full_name.toLowerCase().includes(search.toLowerCase()) ||
      student.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <LuGraduationCap size={28} className={styles.titleIcon} />
              <h1 className={styles.title}>Students</h1>
            </div>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
            <button
              className={styles.createButton}
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
            >
              Create +
            </button>
          </div>

          <div className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeaderRow}>
                    <th className={styles.tableHeader}>Name</th>
                    <th className={styles.tableHeader}>Email</th>
                    <th className={styles.tableHeader}>Status</th>
                    <th className={styles.tableHeader}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className={styles.tableCell}>
                        Loading...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className={styles.tableCell}>
                        No students found
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => {
                      const status = getStatusDisplay(student.last_active);
                      return (
                        <tr key={student.id} className={styles.tableRow}>
                          <td className={styles.tableCell}>
                            {student.full_name}
                          </td>
                          <td className={`${styles.tableCell} ${styles.muted}`}>
                            {student.email}
                          </td>
                          <td className={styles.tableCell}>
                            <span
                              className={`${styles.badge} ${
                                status === "Active"
                                  ? styles.badgeActive
                                  : styles.badgeDisabled
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className={styles.tableCell}>
                            <div className={styles.actionButtons}>
                              <button
                                className={`${styles.buttonSmall} ${styles.buttonOutline}`}
                                onClick={() => setEditingStudentId(student.id)}
                              >
                                Edit
                              </button>
                              <button className={styles.buttonSmall}>
                                {status === "Active" ? "Disable" : "Enable"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit form - opens when editingStudentId is set */}
          {editingStudentId &&
            (() => {
              const student = students.find((s) => s.id === editingStudentId);
              if (!student) return null;

              return (
                <div className={styles.formCard}>
                  <div className={styles.formHeader}>
                    <h3 className={styles.formTitle}>Edit Student</h3>
                    <button
                      onClick={() => setEditingStudentId(null)}
                      className={styles.closeButton}
                      aria-label="Close"
                    >
                      <LuX size={20} />
                    </button>
                  </div>
                  <div className={styles.formContent}>
                    <div className={styles.formRow}>
                      <div className={styles.formField}>
                        <label htmlFor="name" className={styles.label}>
                          Name
                        </label>
                        <input
                          id="name"
                          type="text"
                          defaultValue={student.full_name}
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.formField}>
                        <label htmlFor="email" className={styles.label}>
                          Email
                        </label>
                        <input
                          id="email"
                          type="email"
                          defaultValue={student.email}
                          className={styles.input}
                        />
                      </div>
                    </div>
                    <div className={styles.formActions}>
                      <button className={styles.button}>Save changes</button>
                      <button
                        className={styles.buttonOutline}
                        onClick={() => setEditingStudentId(null)}
                      >
                        Cancel
                      </button>
                      <button className={styles.buttonGhost}>
                        Reset password
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
        </div>
      </main>

      <Footer />

      {/* Create Student Modal */}
      <CreateStudentAdminModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          // Refresh students list after successful creation
          setIsLoading(true);
          fetchStudents();
        }}
      />
    </div>
  );
}
