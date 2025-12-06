"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-users.module.css";
import dangerStyles from "@/components/modals/DangerModalBase.module.css";
import { LuSearch, LuBookOpen } from "react-icons/lu";
import { Profile } from "@/types";
import {
  CreateTeacherAdminModal,
  EditTeacherAdminModal,
  DeleteTeacherAdminModal,
} from "@/components/modals";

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
  // ID of the teacher being deleted - used to open/close the delete modal
  const [deletingTeacherId, setDeletingTeacherId] = useState<string | null>(
    null
  );
  // State for create modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTeachers = async () => {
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
  };

  useEffect(() => {
    fetchTeachers();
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
                              <button
                                className={`${styles.buttonSmall} ${dangerStyles.buttonDanger}`}
                                onClick={() => setDeletingTeacherId(teacher.id)}
                              >
                                Delete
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
        </div>
      </main>

      <Footer />

      {/* Create Teacher Modal */}
      <CreateTeacherAdminModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          setIsCreateModalOpen(false);
          fetchTeachers();
        }}
      />

      {/* Edit Teacher Modal */}
      <EditTeacherAdminModal
        isOpen={!!editingTeacherId}
        onClose={() => setEditingTeacherId(null)}
        onSuccess={() => {
          setEditingTeacherId(null);
          fetchTeachers();
        }}
        teacher={
          editingTeacherId
            ? teachers.find((t) => t.id === editingTeacherId) || null
            : null
        }
      />

      {/* Delete Teacher Modal */}
      <DeleteTeacherAdminModal
        isOpen={!!deletingTeacherId}
        onClose={() => setDeletingTeacherId(null)}
        onSuccess={() => {
          setDeletingTeacherId(null);
          fetchTeachers();
        }}
        teacher={
          deletingTeacherId
            ? teachers.find((t) => t.id === deletingTeacherId) || null
            : null
        }
      />
    </div>
  );
}
