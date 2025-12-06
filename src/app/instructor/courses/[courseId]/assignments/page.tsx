"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-assignments.module.css";
import {
  LuPlus,
  LuSearch,
  LuFilter,
  LuCalendar,
  LuFileText,
  LuEllipsis,
} from "react-icons/lu";
import { Assignment } from "@/types";
import { formatDate } from "@/utils/generalUtils";
import { useAuth } from "@/context/AuthContext";

export default function InstructorAssignments() {
  const params = useParams();
  const courseId = params.courseId as string;
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [search, setSearch] = useState("");
  const filteredAssignments = assignments.filter((assignment) =>
    assignment.title.toLowerCase().includes(search.toLowerCase())
  );

  const { user } = useAuth();
  const instructorId = user?.id || null;

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "published":
        return styles.statusPublished;
      case "draft":
        return styles.statusDraft;
      case "closed":
        return styles.statusClosed;
      default:
        return styles.statusDraft;
    }
  };

  useEffect(() => {
    if (!instructorId || !courseId) return;
    
    (async function () {
      try {
        const response = await fetch(
          `/api/instructor/courses/${courseId}/assignments?instructorId=${instructorId}`
        );
        const data = await response.json();

        console.log("Assignments data:", data);

        if (response.status !== 200) {
          throw new Error("Failed to fetch assignments data");
        }
        setAssignments(data);
      } catch (error) {
        console.error("Error fetching assignments:", error);
      }
    })();
  }, [instructorId, courseId]);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          {/* Header */}
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Assignments</h1>
              <p className={styles.subtitle}>
                Manage labs, homeworks, and quizzes.
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className={styles.primaryButton}
            >
              <LuPlus size={18} />
              <span>
                {showCreateForm ? "Cancel Creation" : "New Assignment"}
              </span>
            </button>
          </div>

          {/* Create Form Overlay/Area */}
          {showCreateForm && (
            <div className={styles.createFormContainer}>
              <div className={styles.formHeader}>
                <h2 className={styles.formTitle}>Create New Assignment</h2>
              </div>
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Lab 3: Series Circuits"
                    className={styles.input}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Due Date</label>
                  <input type="date" className={styles.input} />
                </div>
                <div className={styles.formGroupFull}>
                  <label>Description</label>
                  <textarea
                    placeholder="Describe the assignment objectives..."
                    className={styles.textarea}
                    rows={4}
                  />
                </div>
                <div className={styles.formActions}>
                  <button className={styles.primaryButton}>
                    Publish Assignment
                  </button>
                  <button className={styles.secondaryButton}>
                    Save as Draft
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Toolbar */}
          <div className={styles.toolbar}>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search assignments..."
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className={styles.filterButton}>
              <LuFilter size={16} />
              <span>Filter</span>
            </button>
          </div>

          {/* Assignments List */}
          <div className={styles.listContainer}>
            {filteredAssignments.map((assignment) => (
              <div key={assignment.id} className={styles.assignmentCard}>
                <div className={styles.cardLeft}>
                  <div className={styles.iconBox}>
                    <LuFileText size={24} />
                  </div>
                  <div className={styles.cardInfo}>
                    <h3 className={styles.cardTitle}>{assignment.title}</h3>
                    <div className={styles.cardMeta}>
                      <div className={styles.metaItem}>
                        <LuCalendar size={14} />
                        <span>Due {formatDate(assignment.due_date)}</span>
                      </div>
                      <div className={styles.metaDivider} />
                      <span
                        className={`${styles.statusBadge} ${getStatusClass(
                          assignment.status
                        )}`}
                      >
                        {assignment.status.charAt(0).toUpperCase() +
                          assignment.status.slice(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.cardRight}>
                  <div className={styles.statsBox}>
                    <div className={styles.progressBar}>
                      <div
                        className={styles.progressFill}
                        style={{
                          width: `${
                            ((assignment.submission_count || 0) /
                              (assignment.student_count || 1)) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                    <span className={styles.statsText}>
                      <strong>{assignment.submission_count || 0}</strong>/
                      {assignment.student_count || 0} submitted
                    </span>
                  </div>

                  <div className={styles.actions}>
                    <Link
                      href={`/instructor/courses/${courseId}/assignments/${assignment.id}`}
                      className={styles.viewButton}
                    >
                      Manage
                    </Link>
                    <button className={styles.iconButton}>
                      <LuEllipsis size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
