"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-assignment-detail.module.css";
import {
  LuArrowLeft,
  LuClock,
  LuFileText,
  LuCircleCheck,
  LuExternalLink,
  LuDownload,
} from "react-icons/lu";

export default function InstructorAssignmentDetail() {
  const params = useParams();
  const courseId = params.courseId as string;
  const assignmentId = params.assignmentId as string;

  const assignment = {
    id: assignmentId,
    title: "RC Circuit Analysis",
    course: "ECOM2301 - Electrical Circuits I",
    dueDate: "2024-01-20",
    status: "Published",
    description:
      "Design and analyze an RC low-pass filter with a cutoff frequency of 1kHz. Calculate the time constant and verify using simulation.",
    templateName: "Lab 2: RC circuit template",
  };

  const submissions = [
    {
      id: "1",
      studentName: "Ahmed Mohammed",
      submittedAt: "2024-01-14 16:45",
      status: "Graded",
      grade: "92/100",
    },
    {
      id: "2",
      studentName: "Sara Ali",
      submittedAt: "2024-01-15 10:20",
      status: "Graded",
      grade: "88/100",
    },
    {
      id: "3",
      studentName: "Omar Hassan",
      submittedAt: "2024-01-16 14:30",
      status: "Submitted",
      grade: "—",
    },
    {
      id: "4",
      studentName: "Layla Ibrahim",
      submittedAt: "2024-01-17 09:15",
      status: "Submitted",
      grade: "—",
    },
  ];

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.topNav}>
            <Link
              href={`/instructor/courses/${courseId}/assignments`}
              className={styles.backLink}
            >
              <LuArrowLeft size={16} />
              <span>Back to Assignments</span>
            </Link>
          </div>

          {/* Title Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <div className={styles.statusBadge}>
                <span className={styles.dot} />
                {assignment.status}
              </div>
              <h1 className={styles.title}>{assignment.title}</h1>
              <div className={styles.metaRow}>
                <div className={styles.metaItem}>
                  <LuFileText size={16} />
                  <span>{assignment.course}</span>
                </div>
                <div className={styles.metaItem}>
                  <LuClock size={16} />
                  <span>Due {assignment.dueDate}</span>
                </div>
              </div>
            </div>
            <div className={styles.headerActions}>
              <button className={styles.secondaryButton}>Edit Settings</button>
              <button className={styles.primaryButton}>Grade All</button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Left: Submissions List */}
            <div className={styles.submissionsSection}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.sectionTitle}>Student Submissions</h2>
                  <div className={styles.filterTabs}>
                    <button className={`${styles.tab} ${styles.activeTab}`}>
                      All (38)
                    </button>
                    <button className={styles.tab}>To Grade (6)</button>
                    <button className={styles.tab}>Graded (32)</button>
                  </div>
                </div>

                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th>Grade</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((submission) => (
                        <tr key={submission.id}>
                          <td>
                            <div className={styles.studentCell}>
                              <div className={styles.avatar}>
                                {submission.studentName.charAt(0)}
                              </div>
                              <span className={styles.studentName}>
                                {submission.studentName}
                              </span>
                            </div>
                          </td>
                          <td className={styles.cellMuted}>
                            {submission.submittedAt}
                          </td>
                          <td>
                            <span
                              className={`${styles.statusTag} ${
                                submission.status === "Graded"
                                  ? styles.tagSuccess
                                  : styles.tagWarning
                              }`}
                            >
                              {submission.status}
                            </span>
                          </td>
                          <td>
                            <span className={styles.gradeText}>
                              {submission.grade}
                            </span>
                          </td>
                          <td>
                            <Link
                              href={`/submissions/${submission.id}`}
                              className={styles.actionLink}
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right: Details & Stats */}
            <div className={styles.detailsColumn}>
              {/* Instructions Card */}
              <div className={styles.card}>
                <h3 className={styles.cardTitleSmall}>Instructions</h3>
                <p className={styles.description}>{assignment.description}</p>

                {assignment.templateName && (
                  <div className={styles.attachmentBox}>
                    <div className={styles.attachmentIcon}>
                      <LuCircleCheck size={20} />
                    </div>
                    <div className={styles.attachmentInfo}>
                      <span className={styles.attachmentLabel}>
                        Linked Template
                      </span>
                      <span className={styles.attachmentName}>
                        {assignment.templateName}
                      </span>
                    </div>
                    <button className={styles.iconButton}>
                      <LuExternalLink size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className={styles.card}>
                <h3 className={styles.cardTitleSmall}>Performance</h3>
                <div className={styles.statsGrid}>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>88.5</span>
                    <span className={styles.statLabel}>Avg Score</span>
                  </div>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>38</span>
                    <span className={styles.statLabel}>Submitted</span>
                  </div>
                  <div className={styles.statBox}>
                    <span className={styles.statValue}>7</span>
                    <span className={styles.statLabel}>Late</span>
                  </div>
                </div>
                <div className={styles.downloadBox}>
                  <button className={styles.downloadButton}>
                    <LuDownload size={16} />
                    Export Grades
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
