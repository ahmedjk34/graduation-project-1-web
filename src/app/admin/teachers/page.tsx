"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-users.module.css";
import { LuSearch, LuX, LuBookOpen } from "react-icons/lu";
import { Profile } from "@/types";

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

export default function AdminTeachers() {
  const [search, setSearch] = useState("");
  // ID of the teacher being edited - used to open/close the edit form
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async function () {
      try {
        const response = await fetch("/api/admin/teachers");
        const data = await response.json();

        if (response.status !== 200) {
          throw new Error("Failed to fetch teachers data");
        }
        setTeachers(data);
      } catch (error) {
        console.error("Error fetching teachers:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const filteredTeachers = teachers.filter(
    (teacher) =>
      teacher.full_name.toLowerCase().includes(search.toLowerCase()) ||
      teacher.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <LuBookOpen size={28} className={styles.titleIcon} />
              <h1 className={styles.title}>Teachers</h1>
            </div>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search teachers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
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
                  ) : filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className={styles.tableCell}>
                        No teachers found
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((teacher) => {
                      const status = getStatusDisplay(teacher.last_active);
                      return (
                        <tr key={teacher.id} className={styles.tableRow}>
                          <td className={styles.tableCell}>
                            {teacher.full_name}
                          </td>
                          <td className={`${styles.tableCell} ${styles.muted}`}>
                            {teacher.email}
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
                                onClick={() => setEditingTeacherId(teacher.id)}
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

          {/* Edit form - opens when editingTeacherId is set */}
          {editingTeacherId &&
            (() => {
              const teacher = teachers.find((t) => t.id === editingTeacherId);
              if (!teacher) return null;

              return (
                <div className={styles.formCard}>
                  <div className={styles.formHeader}>
                    <h3 className={styles.formTitle}>Edit Teacher</h3>
                    <button
                      onClick={() => setEditingTeacherId(null)}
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
                          defaultValue={teacher.full_name}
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
                          defaultValue={teacher.email}
                          className={styles.input}
                        />
                      </div>
                    </div>
                    <div className={styles.formActions}>
                      <button className={styles.button}>Save changes</button>
                      <button
                        className={styles.buttonOutline}
                        onClick={() => setEditingTeacherId(null)}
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
    </div>
  );
}
