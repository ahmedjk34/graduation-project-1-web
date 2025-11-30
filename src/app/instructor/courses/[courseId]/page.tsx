"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-course-detail.module.css";
import {
  LuArrowLeft,
  LuUsers,
  LuFileText,
  LuPlus,
  LuBookOpen,
  LuBeaker,
  LuCheck,
  LuEllipsis,
} from "react-icons/lu";
import type {
  Course,
  Assignment,
  CourseModule,
  CircuitTemplate,
} from "@/types";
import { formatDate } from "@/utils/generalUtils";

interface CourseDetailData {
  course: Course;
  modules: CourseModule[];
  assignments: Assignment[];
  templates: CircuitTemplate[];
}

function getModuleIcon(type: string) {
  switch (type) {
    case "Lecture":
      return <LuBookOpen />;
    case "Lab":
      return <LuBeaker />;
    case "Quiz":
    case "Assignment":
      return <LuCheck />;
    default:
      return <LuFileText />;
  }
}

export default function InstructorCourseDetail() {
  const params = useParams();
  const courseId = params.courseId as string;

  const [data, setData] = useState<CourseDetailData | null>(null);

  useEffect(() => {
    async function fetchCourseDetail() {
      if (!courseId) return;
      try {
        const response = await fetch(`/api/instructor/courses/${courseId}`);
        if (!response.ok) throw new Error("Failed to fetch course");
        const courseData = await response.json();
        setData(courseData);
      } catch (error) {
        console.error("Error fetching course detail:", error);
      }
    }

    fetchCourseDetail();
  }, [courseId]);

  if (!data) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>
            <p>Loading...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const { course, modules, assignments, templates } = data;

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <nav className={styles.breadcrumb}>
            <Link href="/instructor/courses" className={styles.breadcrumbLink}>
              <LuArrowLeft size={18} />
              <span>Courses</span>
            </Link>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>{course.code}</span>
          </nav>

          <section className={styles.header}>
            <div className={styles.headerMain}>
              <div className={styles.badges}>
                <span className={styles.code}>{course.code}</span>
                <span className={styles.semester}>{course.semester}</span>
              </div>
              <h1 className={styles.title}>{course.name}</h1>
              {course.description && (
                <p className={styles.description}>{course.description}</p>
              )}
            </div>

            <div className={styles.headerActions}>
              <Link
                href={`/instructor/courses/${courseId}/students`}
                className={styles.btnPrimary}
              >
                <LuUsers size={18} />
                <span>Students</span>
              </Link>
              <button className={styles.btnSecondary}>Settings</button>
            </div>
          </section>

          <div className={styles.stats}>
            <div className={`${styles.stat} ${styles.statBlue}`}>
              <div className={styles.statIcon}>
                <LuUsers size={20} />
              </div>
              <div className={styles.statContent}>
                <div className={styles.statNumber}>
                  {course.student_count ?? 0}
                </div>
                <div className={styles.statLabel}>Enrolled Students</div>
              </div>
            </div>

            <div className={`${styles.stat} ${styles.statPurple}`}>
              <div className={styles.statIcon}>
                <LuFileText size={20} />
              </div>
              <div className={styles.statContent}>
                <div className={styles.statNumber}>
                  {course.total_assignments ?? 0}
                </div>
                <div className={styles.statLabel}>Total Assignments</div>
              </div>
            </div>

            <div className={`${styles.stat} ${styles.statGreen}`}>
              <div className={styles.statIcon}>
                <LuBookOpen size={20} />
              </div>
              <div className={styles.statContent}>
                <div className={styles.statNumber}>{modules.length}</div>
                <div className={styles.statLabel}>Course Modules</div>
              </div>
            </div>
          </div>

          <div className={styles.grid}>
            <div className={styles.mainCol}>
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <div>
                    <h2 className={styles.sectionTitle}>
                      Course Modules
                      <span className={styles.sectionCount}>
                        {modules.length}
                      </span>
                    </h2>
                  </div>
                  <button className={styles.btnAdd}>
                    <LuPlus size={18} />
                    <span>Add Module</span>
                  </button>
                </div>

                <div className={styles.modules}>
                  {modules.map((module) => (
                    <article key={module.id} className={styles.module}>
                      <div className={styles.moduleHeader}>
                        <div className={styles.moduleIcon}>
                          {getModuleIcon(module.type)}
                        </div>
                        <span
                          className={`${styles.moduleStatus} ${
                            module.status === "Published"
                              ? styles.moduleStatusPublished
                              : styles.moduleStatusDraft
                          }`}
                        >
                          {module.status}
                        </span>
                      </div>
                      <div>
                        <h3 className={styles.moduleTitle}>{module.title}</h3>
                        <p className={styles.moduleType}>{module.type}</p>
                      </div>
                      <button className={styles.moduleOptions}>
                        <LuEllipsis size={18} />
                      </button>
                    </article>
                  ))}
                </div>
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <div>
                    <h2 className={styles.sectionTitle}>
                      Assignments
                      <span className={styles.sectionCount}>
                        {assignments.length}
                      </span>
                    </h2>
                  </div>
                  <Link
                    href={`/instructor/courses/${courseId}/assignments`}
                    className={styles.btnViewAll}
                  >
                    View All
                    <LuArrowLeft
                      size={16}
                      style={{ transform: "rotate(180deg)" }}
                    />
                  </Link>
                </div>

                <div className={styles.table}>
                  <table>
                    <thead>
                      <tr>
                        <th>Assignment Title</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Submissions</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment) => (
                        <tr key={assignment.id}>
                          <td>
                            <div className={styles.assignmentTitle}>
                              {assignment.title}
                            </div>
                          </td>
                          <td>
                            <div className={styles.assignmentDate}>
                              {formatDate(assignment.due_date)}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles.badge} ${styles.badgeActive}`}
                            >
                              {assignment.status}
                            </span>
                          </td>
                          <td>
                            <div className={styles.submissions}>
                              <span className={styles.submissionCount}>
                                {assignment.submission_count ?? 0}
                              </span>
                              <span>/</span>
                              <span className={styles.submissionTotal}>
                                {assignment.student_count ?? 0}
                              </span>
                            </div>
                          </td>
                          <td>
                            <Link
                              href={`/instructor/courses/${courseId}/assignments/${assignment.id}`}
                              className={styles.btnReview}
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <aside className={styles.sidebar}>
              <div className={styles.sidebarCard}>
                <div className={styles.sidebarHeader}>
                  <h3 className={styles.sidebarTitle}>Circuit Templates</h3>
                  <button className={styles.sidebarBtnAdd}>
                    <LuPlus size={16} />
                  </button>
                </div>

                <div className={styles.templates}>
                  {templates.map((template) => (
                    <div key={template.id} className={styles.template}>
                      <div className={styles.templateIcon}>
                        <LuBeaker size={20} />
                      </div>
                      <div>
                        <h4 className={styles.templateTitle}>
                          {template.name}
                        </h4>
                        {template.description && (
                          <p className={styles.templateDescription}>
                            {template.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button className={styles.sidebarFooter}>
                  Browse Template Library
                </button>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
