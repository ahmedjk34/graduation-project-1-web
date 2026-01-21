"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import styles from "@/styles/instructor-students.module.css";
import {
  LuSearch,
  LuMail,
  LuGraduationCap,
  LuEllipsis,
  LuTrendingUp,
  LuUsers,
  LuUserPlus,
  LuTrash2,
  LuLoader,
} from "react-icons/lu";
import { AddStudentModal } from "@/components/modals/instructor/student/AddStudentModal";
import { RemoveStudentModal } from "@/components/modals/instructor/student/RemoveStudentModal";
import type { EnrolledStudent } from "@/types/serviceTypes";
import { formatTimeAgo } from "@/utils/generalUtils";

export default function InstructorStudents() {
  const params = useParams();
  const courseId = params.courseId as string;
  const { user } = useAuth();
  const instructorId = user?.id ?? null;
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState<EnrolledStudent | null>(null);

  useEffect(() => {
    if (!courseId) return;

    async function fetchStudents() {
      try {
        setIsLoading(true);
        setError(null);
        const response = await axios.get(
          `/api/instructor/courses/${courseId}/students`
        );
        setStudents(response.data);
      } catch (err: any) {
        console.error("Error fetching students:", err);
        setError("Failed to load students. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchStudents();
  }, [courseId]);

  function handleAddSuccess() {
    if (!courseId) return;
    setIsLoading(true);
    axios
      .get(`/api/instructor/courses/${courseId}/students`)
      .then((response) => {
        setStudents(response.data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Error refetching students:", err);
        setError("Failed to refresh students list.");
        setIsLoading(false);
      });
  }

  function handleRemoveClick(student: EnrolledStudent, e: React.MouseEvent) {
    e.stopPropagation();
    setStudentToRemove(student);
    setIsRemoveModalOpen(true);
  }

  function handleRemoveSuccess() {
    if (!courseId) return;
    setIsLoading(true);
    axios
      .get(`/api/instructor/courses/${courseId}/students`)
      .then((response) => {
        setStudents(response.data);
        setIsLoading(false);
        setSelectedStudent(null); // Clear selection if removed student was selected
      })
      .catch((err) => {
        console.error("Error refetching students:", err);
        setError("Failed to refresh students list.");
        setIsLoading(false);
      });
  }

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();
    return (
      student.student_name.toLowerCase().includes(query) ||
      student.student_email.toLowerCase().includes(query)
    );
  });

  const selectedStudentData = students.find(
    (s) => s.student_id === selectedStudent
  );

  return (
    <div className={styles.page}>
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
              <button
                className={styles.addButton}
                onClick={() => setIsAddModalOpen(true)}
              >
                <LuUserPlus size={16} />
                <span>Add Student</span>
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
                      <th>Last Active</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={5} className={styles.loadingCell}>
                          <div className={styles.loadingState}>
                            <LuLoader className={styles.loaderIcon} size={20} />
                            <span>Loading students...</span>
                          </div>
                        </td>
                      </tr>
                    ) : error ? (
                      <tr>
                        <td colSpan={5} className={styles.errorCell}>
                          <div className={styles.errorState}>{error}</div>
                        </td>
                      </tr>
                    ) : filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={styles.emptyCell}>
                          <div className={styles.emptyState}>
                            {search
                              ? "No students match your search."
                              : "No students enrolled yet."}
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => (
                        <tr
                          key={student.student_id}
                          className={`${styles.row} ${
                            selectedStudent === student.student_id
                              ? styles.rowSelected
                              : ""
                          }`}
                          onClick={() => setSelectedStudent(student.student_id)}
                        >
                          <td>
                            <div className={styles.studentInfo}>
                              <div className={styles.avatar}>
                                {student.student_avatar_url ? (
                                  <img
                                    src={student.student_avatar_url}
                                    alt={student.student_name}
                                    className={styles.avatarImage}
                                  />
                                ) : (
                                  student.student_name.charAt(0)
                                )}
                              </div>
                              <div>
                                <p className={styles.studentName}>
                                  {student.student_name}
                                </p>
                                <p className={styles.studentEmail}>
                                  {student.student_email}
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
                            {student.assignments_completed}/
                            {student.assignments_total}
                          </td>
                          <td className={styles.cellMuted}>
                            {student.last_active
                              ? formatTimeAgo(student.last_active)
                              : "Never"}
                          </td>
                          <td>
                            <button
                              className={styles.iconButton}
                              onClick={(e) => handleRemoveClick(student, e)}
                              title="Remove student"
                            >
                              <LuTrash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Side Detail Panel */}
            {selectedStudentData ? (
              <div className={styles.detailPanel}>
                <div className={styles.detailHeader}>
                  <div className={styles.detailAvatarLarge}>
                    {selectedStudentData.student_avatar_url ? (
                      <img
                        src={selectedStudentData.student_avatar_url}
                        alt={selectedStudentData.student_name}
                        className={styles.detailAvatarImage}
                      />
                    ) : (
                      selectedStudentData.student_name.charAt(0)
                    )}
                  </div>
                  <h2 className={styles.detailName}>
                    {selectedStudentData.student_name}
                  </h2>
                  <p className={styles.detailEmail}>
                    {selectedStudentData.student_email}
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
                      <LuTrendingUp className={styles.statIcon} />
                      <span className={styles.statVal}>
                        {selectedStudentData.progress}%
                      </span>
                      <span className={styles.statLbl}>Progress</span>
                    </div>
                    <div className={styles.statBox}>
                      <LuGraduationCap className={styles.statIcon} />
                      <span className={styles.statVal}>
                        {selectedStudentData.assignments_completed}/
                        {selectedStudentData.assignments_total}
                      </span>
                      <span className={styles.statLbl}>Assignments</span>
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

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        courseId={courseId}
        instructorId={instructorId ?? ""}
        onSuccess={handleAddSuccess}
      />

      <RemoveStudentModal
        isOpen={isRemoveModalOpen}
        onClose={() => {
          setIsRemoveModalOpen(false);
          setStudentToRemove(null);
        }}
        student={studentToRemove}
        courseId={courseId}
        onSuccess={handleRemoveSuccess}
      />
    </div>
  );
}
