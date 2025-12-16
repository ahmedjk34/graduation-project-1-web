"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-submission-detail.module.css";
import {
  LuArrowLeft,
  LuFileText,
  LuDownload,
  LuExternalLink,
  LuSave,
  LuCheckCheck,
  LuClock,
  LuUser,
  LuCalendar,
  LuFile,
  LuImage,
  LuFileArchive,
} from "react-icons/lu";
import type { Submission, Assignment, Profile, Course } from "@/types";

// Extended types for dummy data to include new fields
interface ExtendedSubmission extends Submission {
  student?: Profile;
  assignment?: Assignment & { course?: Course };
}

// Dummy Data
const DUMMY_SUBMISSION: ExtendedSubmission = {
  id: "sub-123",
  assignment_id: "assign-456",
  student_id: "student-789",
  circuit_id: "circuit-101",
  status: "submitted",
  submitted_at: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
  grade: null,
  feedback: "",
  graded_at: null,
  graded_by: null,
  created_at: new Date(Date.now() - 172800000).toISOString(),
  updated_at: new Date(Date.now() - 86400000).toISOString(),
  content:
    "Here is my submission for the final project. I have implemented all the required features including the advanced circuit simulation.",
  attachment_url: "https://example.com/submission.pdf",
  student: {
    id: "student-789",
    role: "student",
    full_name: "John Doe",
    email: "john.doe@example.com",
    avatar_url: null,
    bio: "Computer Engineering Student",
    last_active: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  assignment: {
    id: "assign-456",
    course_id: "course-001",
    title: "Final Circuit Design Project",
    description: "Design a complex circuit using the provided template.",
    instructions: "Follow the guidelines...",
    due_date: new Date(Date.now() + 86400000).toISOString(), // Due tomorrow
    max_points: 100,
    status: "published",
    template_id: "template-202",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    attachment_url: null,
    course: {
      id: "course-001",
      code: "EE101",
      name: "Introduction to Electronics",
      description: "Basic electronics course",
      semester: "Fall 2024",
      instructor_id: "inst-001",
      status: "active",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  },
};

export default function InstructorSubmissionDetail() {
  const params = useParams();
  const router = useRouter();
  const submissionId = params.submissionId as string;

  const [submission, setSubmission] = useState<ExtendedSubmission | null>(null);
  const [grade, setGrade] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Simulate API fetch
    const fetchSubmission = async () => {
      // In a real app, we would fetch from /api/instructor/submissions/${submissionId}
      // For now, use dummy data
      setTimeout(() => {
        setSubmission(DUMMY_SUBMISSION);
        if (DUMMY_SUBMISSION.grade !== null) {
          setGrade(DUMMY_SUBMISSION.grade.toString());
        }
        if (DUMMY_SUBMISSION.feedback) {
          setFeedback(DUMMY_SUBMISSION.feedback);
        }
      }, 500);
    };

    fetchSubmission();
  }, [submissionId]);

  const handleSaveGrade = async () => {
    setIsSaving(true);
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      alert("Grade saved successfully!");
      // Update local state to reflect "graded" status
      if (submission) {
        setSubmission({
          ...submission,
          status: "graded",
          grade: parseFloat(grade),
          feedback: feedback,
          graded_at: new Date().toISOString(),
        });
      }
    }, 1000);
  };

  const getFileIcon = (url: string) => {
    if (url.endsWith(".pdf"))
      return <LuFileText className={styles.attachmentIcon} />;
    if (url.match(/\.(jpg|jpeg|png|gif)$/i))
      return <LuImage className={styles.attachmentIcon} />;
    if (url.match(/\.(zip|rar|7z)$/i))
      return <LuFileArchive className={styles.attachmentIcon} />;
    return <LuFile className={styles.attachmentIcon} />;
  };

  const getFileName = (url: string) => {
    return url.split("/").pop() || "Attached File";
  };

  if (!submission) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  const isLate =
    submission.assignment?.due_date &&
    submission.submitted_at &&
    new Date(submission.submitted_at) >
      new Date(submission.assignment.due_date);

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          {/* Top Nav */}
          <div className={styles.topNav}>
            <Link
              href={`/instructor/courses/${submission.assignment?.course_id}/assignments/${submission.assignment_id}`}
              className={styles.backLink}
            >
              <LuArrowLeft size={16} />
              Back to Assignment
            </Link>
          </div>

          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <div className={styles.headerBadges}>
                <span
                  className={`${styles.statusBadge} ${
                    submission.status === "graded"
                      ? styles.statusGraded
                      : styles.statusSubmitted
                  }`}
                >
                  <div className={styles.dot} />
                  {submission.status.replace("_", " ")}
                </span>
                {isLate && (
                  <span
                    className={`${styles.statusBadge} ${styles.statusLate}`}
                  >
                    Late Submission
                  </span>
                )}
              </div>
              <h1 className={styles.title}>
                {submission.student?.full_name}&apos;s Submission
              </h1>
              <div className={styles.subtitle}>
                <span>{submission.assignment?.title}</span>
                <span>•</span>
                <span>{submission.assignment?.course?.code}</span>
              </div>
            </div>
            <div className={styles.headerActions}>
              <button
                className={`${styles.actionButton} ${styles.primaryButton}`}
                onClick={handleSaveGrade}
                disabled={isSaving}
              >
                {isSaving ? <LuClock className="animate-spin" /> : <LuSave />}
                {isSaving ? "Saving..." : "Save Grade"}
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {/* Left Column: Content & Grading */}
            <div className={styles.leftColumn}>
              {/* Submission Content Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>
                    <LuFileText size={20} />
                    Submission Content
                  </h2>
                  {submission.submitted_at && (
                    <span className={styles.timestamp}>
                      Submitted on{" "}
                      {new Date(submission.submitted_at).toLocaleString()}
                    </span>
                  )}
                </div>
                <div className={styles.cardContent}>
                  {submission.content && (
                    <div className={styles.textContent}>
                      {submission.content}
                    </div>
                  )}

                  {submission.attachment_url && (
                    <div
                      style={{ marginTop: submission.content ? "1.5rem" : "0" }}
                    >
                      <a
                        href={submission.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.attachment}
                      >
                        {getFileIcon(submission.attachment_url)}
                        <div className={styles.attachmentInfo}>
                          <span className={styles.attachmentName}>
                            {getFileName(submission.attachment_url)}
                          </span>
                          <span className={styles.attachmentType}>
                            Click to download or view
                          </span>
                        </div>
                        <LuDownload size={20} />
                      </a>
                    </div>
                  )}

                  {!submission.content && !submission.attachment_url && (
                    <p className="text-muted-foreground italic">
                      No content provided.
                    </p>
                  )}
                </div>
              </div>

              {/* Grading Card */}
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>
                    <LuCheckCheck size={20} />
                    Grading & Feedback
                  </h2>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.gradingForm}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Grade</label>
                      <div className={styles.gradeInputWrapper}>
                        <input
                          type="number"
                          min="0"
                          max={submission.assignment?.max_points}
                          value={grade}
                          onChange={(e) => setGrade(e.target.value)}
                          className={`${styles.input} ${styles.gradeInput}`}
                          placeholder="0"
                        />
                        <span className={styles.maxPoints}>
                          / {submission.assignment?.max_points} points
                        </span>
                      </div>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Feedback</label>
                      <textarea
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        className={`${styles.input} ${styles.textarea}`}
                        placeholder="Enter feedback for the student..."
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Info Sidebar */}
            <div className={styles.rightColumn}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h2 className={styles.cardTitle}>Submission Details</h2>
                </div>
                <div className={styles.cardContent}>
                  <div className={styles.infoList}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Student</span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold">
                          {submission.student?.full_name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className={styles.infoValue}>
                            {submission.student?.full_name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {submission.student?.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Submitted At</span>
                      <span className={styles.infoValue}>
                        {submission.submitted_at
                          ? new Date(submission.submitted_at).toLocaleString()
                          : "Not submitted"}
                      </span>
                    </div>

                    {submission.circuit_id && (
                      <div className={styles.infoItem}>
                        <span className={styles.infoLabel}>Circuit Design</span>
                        <Link
                          href={`/circuit/${submission.circuit_id}`}
                          className={styles.templateLink}
                          target="_blank"
                        >
                          View Circuit <LuExternalLink size={14} />
                        </Link>
                      </div>
                    )}

                    {submission.assignment?.template_id && (
                      <div className={styles.infoItem}>
                        <span className={styles.infoLabel}>
                          Based on Template
                        </span>
                        <Link
                          href={`/template/${submission.assignment.template_id}`}
                          className={styles.templateLink}
                          target="_blank"
                        >
                          View Template <LuExternalLink size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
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
