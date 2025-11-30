"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-users.module.css";
import { LuSearch, LuX } from "react-icons/lu";
import { Profile } from "@/types";

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [users, setUsers] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async function () {
      try {
        const response = await fetch("/api/admin/users");
        const data = await response.json();

        if (response.status !== 200) {
          throw new Error("Failed to fetch users data");
        }
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const filteredUsers = users.filter(
    (user) =>
      user.full_name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase())
  );

  const currentEditingUser = editingUser
    ? users.find((u) => u.id === editingUser)
    : null;

  const getRoleDisplay = (role: string) => {
    switch (role) {
      case "instructor":
        return "professor";
      default:
        return role;
    }
  };

  const getStatusDisplay = (lastActive: string | null) => {
    if (!lastActive) return "Inactive";
    const lastActiveDate = new Date(lastActive);
    const now = new Date();
    const daysSinceActive = Math.floor(
      (now.getTime() - lastActiveDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceActive <= 7) return "Active";
    if (daysSinceActive <= 30) return "Recently Active";
    return "Inactive";
  };

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <h1 className={styles.title}>User Management</h1>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search users..."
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
                    <th className={styles.tableHeader}>Role</th>
                    <th className={styles.tableHeader}>Status</th>
                    <th className={styles.tableHeader}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className={styles.tableCell}>
                        Loading...
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={styles.tableCell}>
                        No users found
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className={styles.tableRow}>
                        <td className={styles.tableCell}>{user.full_name}</td>
                        <td className={`${styles.tableCell} ${styles.muted}`}>
                          {user.email}
                        </td>
                        <td className={styles.tableCell}>
                          <span className={styles.badgeRole}>
                            {getRoleDisplay(user.role)}
                          </span>
                        </td>
                        <td className={styles.tableCell}>
                          <span
                            className={`${styles.badge} ${
                              getStatusDisplay(user.last_active) === "Active"
                                ? styles.badgeActive
                                : styles.badgeDisabled
                            }`}
                          >
                            {getStatusDisplay(user.last_active)}
                          </span>
                        </td>
                        <td className={styles.tableCell}>
                          <div className={styles.actionButtons}>
                            <button
                              className={`${styles.buttonSmall} ${styles.buttonOutline}`}
                              onClick={() => setEditingUser(user.id)}
                            >
                              Edit
                            </button>
                            <button className={styles.buttonSmall}>
                              {getStatusDisplay(user.last_active) === "Active"
                                ? "Disable"
                                : "Enable"}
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

          {editingUser && currentEditingUser && (
            <div className={styles.formCard}>
              <div className={styles.formHeader}>
                <h3 className={styles.formTitle}>Edit User</h3>
                <button
                  onClick={() => setEditingUser(null)}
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
                      defaultValue={currentEditingUser.full_name}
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
                      defaultValue={currentEditingUser.email}
                      className={styles.input}
                    />
                  </div>
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formField}>
                    <label htmlFor="role" className={styles.label}>
                      Role
                    </label>
                    <select
                      id="role"
                      defaultValue={currentEditingUser.role}
                      className={styles.select}
                    >
                      <option value="student">Student</option>
                      <option value="instructor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className={styles.formField}>
                    <label htmlFor="status" className={styles.label}>
                      Status
                    </label>
                    <select
                      id="status"
                      defaultValue={getStatusDisplay(
                        currentEditingUser.last_active
                      )}
                      className={styles.select}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className={styles.formActions}>
                  <button className={styles.button}>Save changes</button>
                  <button
                    className={styles.buttonOutline}
                    onClick={() => setEditingUser(null)}
                  >
                    Cancel
                  </button>
                  <button className={styles.buttonGhost}>Reset password</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
