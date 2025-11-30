"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-students.module.css";
import {
  LuSearch,
  LuFilter,
  LuMail,
  LuGraduationCap,
  LuEllipsis,
  LuTrendingUp,
  LuUsers,
} from "react-icons/lu";

export default function InstructorStudents() {
  const params = useParams();
  const courseId = params.courseId as string;
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const students = [
    {
      id: "1",
      name: "Ahmed Mohammed",
      email: "ahmed@najah.edu",
      progress: 85,
      assignmentsCompleted: 7,
      assignmentsTotal: 8,
      lastActive: "2h ago",
      grade: "A-",
    },
    {
      id: "2",
      name: "Sara Ali",
      email: "sara@najah.edu",
      progress: 92,
      assignmentsCompleted: 8,
      assignmentsTotal: 8,
      lastActive: "1d ago",
      grade: "A",
    },
    {
      id: "3",
      name: "Omar Hassan",
      email: "omar@najah.edu",
      progress: 78,
      assignmentsCompleted: 6,
      assignmentsTotal: 8,
      lastActive: "3h ago",
      grade: "B+",
    },
    {
      id: "4",
      name: "Layla Ibrahim",
      email: "layla@najah.edu",
      progress: 88,
      assignmentsCompleted: 7,
      assignmentsTotal: 8,
      lastActive: "5m ago",
      grade: "A",
    },
  ];

  const selectedStudentData = students.find((s) => s.id === selectedStudent);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          {/* Header & Controls */}
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Students</h1>
              <p className={styles.subtitle}>Track progress and performance.</p>
            </div>
            <div className={styles.controls}>
              <div className={styles.searchWrapper}>
                <LuSearch className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={styles.searchInput}
                />
              </div>
              <button className={styles.filterButton}>
                <LuFilter size={16} />
                <span>Filter</span>
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Main Table */}
            <div className={styles.tableCard}>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Progress</th>
                      <th>Assignments</th>
                      <th>Grade</th>
                      <th>Last Active</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr
                        key={student.id}
                        className={`${styles.row} ${
                          selectedStudent === student.id
                            ? styles.rowSelected
                            : ""
                        }`}
                        onClick={() => setSelectedStudent(student.id)}
                      >
                        <td>
                          <div className={styles.studentInfo}>
                            <div className={styles.avatar}>
                              {student.name.charAt(0)}
                            </div>
                            <div>
                              <p className={styles.studentName}>
                                {student.name}
                              </p>
                              <p className={styles.studentEmail}>
                                {student.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className={styles.progressCell}>
                          <div className={styles.progressWrapper}>
                            <div className={styles.progressBar}>
                              <div
                                className={styles.progressFill}
                                style={{ width: `${student.progress}%` }}
                              />
                            </div>
                            <span className={styles.progressText}>
                              {student.progress}%
                            </span>
                          </div>
                        </td>
                        <td className={styles.cellMuted}>
                          {student.assignmentsCompleted}/
                          {student.assignmentsTotal}
                        </td>
                        <td>
                          <span className={styles.gradeBadge}>
                            {student.grade}
                          </span>
                        </td>
                        <td className={styles.cellMuted}>
                          {student.lastActive}
                        </td>
                        <td>
                          <button className={styles.iconButton}>
                            <LuEllipsis />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Side Detail Panel */}
            {selectedStudentData ? (
              <div className={styles.detailPanel}>
                <div className={styles.detailHeader}>
                  <div className={styles.detailAvatarLarge}>
                    {selectedStudentData.name.charAt(0)}
                  </div>
                  <h2 className={styles.detailName}>
                    {selectedStudentData.name}
                  </h2>
                  <p className={styles.detailEmail}>
                    {selectedStudentData.email}
                  </p>
                  <button className={styles.messageButton}>
                    <LuMail size={16} />
                    Message Student
                  </button>
                </div>

                <div className={styles.detailSection}>
                  <h3 className={styles.detailTitle}>Overview</h3>
                  <div className={styles.statsGrid}>
                    <div className={styles.statBox}>
                      <LuGraduationCap className={styles.statIcon} />
                      <span className={styles.statVal}>
                        {selectedStudentData.grade}
                      </span>
                      <span className={styles.statLbl}>Current Grade</span>
                    </div>
                    <div className={styles.statBox}>
                      <LuTrendingUp className={styles.statIcon} />
                      <span className={styles.statVal}>
                        {selectedStudentData.progress}%
                      </span>
                      <span className={styles.statLbl}>Progress</span>
                    </div>
                  </div>
                </div>

                <div className={styles.detailSection}>
                  <h3 className={styles.detailTitle}>Recent Activity</h3>
                  <div className={styles.activityItem}>
                    <div className={styles.activityDot} />
                    <p className={styles.activityText}>
                      Submitted <strong>Lab 3</strong>
                    </p>
                    <span className={styles.activityTime}>2h ago</span>
                  </div>
                  <div className={styles.activityItem}>
                    <div className={styles.activityDot} />
                    <p className={styles.activityText}>Logged in</p>
                    <span className={styles.activityTime}>5h ago</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.emptyDetail}>
                <div className={styles.emptyIcon}>
                  <LuUsers size={32} />
                </div>
                <p>Select a student to view details</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
