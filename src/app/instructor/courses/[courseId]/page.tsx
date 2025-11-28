"use client";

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

export default function InstructorCourseDetail() {
  const params = useParams();
  const courseId = params.courseId as string;

  //ai generated dummy data
  const course = {
    id: courseId,
    name: "Electrical Circuits I",
    code: "ECOM2301",
    semester: "Spring 2024",
    description:
      "Introduction to circuit analysis, Ohm's law, Kirchhoff's laws, and basic circuit theorems. This course provides the foundation for all future electronics engineering studies.",
    students: 45,
    assignments: 8,
  };

  const modules = [
    {
      id: "1",
      title: "Ohm's Law and Basic Circuits",
      type: "Lecture",
      status: "Published",
      icon: <LuBookOpen />,
    },
    {
      id: "2",
      title: "Kirchhoff's Laws",
      type: "Lecture",
      status: "Published",
      icon: <LuBookOpen />,
    },
    {
      id: "3",
      title: "Series and Parallel Circuits Lab",
      type: "Lab",
      status: "Published",
      icon: <LuBeaker />,
    },
    {
      id: "4",
      title: "Circuit Analysis Quiz",
      type: "Quiz",
      status: "Draft",
      icon: <LuCheck />,
    },
  ];

  const assignments = [
    {
      id: "1",
      title: "RC Circuit Analysis",
      dueDate: "2024-01-20",
      status: "Published",
      submitted: 38,
      total: 45,
    },
    {
      id: "2",
      title: "Voltage Divider Design",
      dueDate: "2024-01-27",
      status: "Published",
      submitted: 12,
      total: 45,
    },
  ];

  const templates = [
    {
      id: "1",
      name: "Series resistor network",
      description: "Basic series circuit template",
    },
    {
      id: "2",
      name: "RC circuit template",
      description: "RC circuit for time constant analysis",
    },
  ];

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          {/* Breadcrumb / Back */}
          <div className={styles.topNav}>
            <Link href="/instructor/courses" className={styles.backLink}>
              <LuArrowLeft size={16} />
              <span>Back to Courses</span>
            </Link>
          </div>

          {/* Hero Header */}
          <div className={styles.hero}>
            <div className={styles.heroContent}>
              <div className={styles.heroTop}>
                <span className={styles.courseCodeBadge}>{course.code}</span>
                <span className={styles.semesterBadge}>{course.semester}</span>
              </div>
              <h1 className={styles.title}>{course.name}</h1>
              <p className={styles.description}>{course.description}</p>

              <div className={styles.statsBar}>
                <div className={styles.statItem}>
                  <LuUsers className={styles.statIcon} />
                  <span className={styles.statValue}>{course.students}</span>
                  <span className={styles.statLabel}>Students</span>
                </div>
                <div className={styles.statSeparator} />
                <div className={styles.statItem}>
                  <LuFileText className={styles.statIcon} />
                  <span className={styles.statValue}>{course.assignments}</span>
                  <span className={styles.statLabel}>Assignments</span>
                </div>
              </div>
            </div>
            <div className={styles.heroActions}>
              <Link
                href={`/instructor/courses/${courseId}/students`}
                className={styles.heroButton}
              >
                Manage Students
              </Link>
              <button className={styles.heroButtonOutline}>Settings</button>
            </div>
          </div>

          {/* Main Grid Layout */}
          <div className={styles.grid}>
            {/* Left Column: Modules & Assignments */}
            <div className={styles.leftColumn}>
              {/* Modules Section */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Course Modules</h2>
                  <button className={styles.iconButton} title="Add Module">
                    <LuPlus size={20} />
                  </button>
                </div>
                <div className={styles.modulesList}>
                  {modules.map((module) => (
                    <div key={module.id} className={styles.moduleCard}>
                      <div className={styles.moduleIconBox}>{module.icon}</div>
                      <div className={styles.moduleContent}>
                        <div className={styles.moduleHeader}>
                          <h3 className={styles.moduleTitle}>{module.title}</h3>
                          <span
                            className={`${styles.statusDot} ${
                              module.status === "Published"
                                ? styles.statusPublished
                                : styles.statusDraft
                            }`}
                          />
                        </div>
                        <p className={styles.moduleType}>{module.type}</p>
                      </div>
                      <button className={styles.moreButton}>
                        <LuEllipsis />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Assignments Section */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Recent Assignments</h2>
                  <Link
                    href={`/instructor/courses/${courseId}/assignments`}
                    className={styles.viewAllLink}
                  >
                    Manage All
                  </Link>
                </div>
                <div className={styles.tableCard}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Due</th>
                        <th>Status</th>
                        <th>Subs</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment) => (
                        <tr key={assignment.id}>
                          <td className={styles.cellTitle}>
                            {assignment.title}
                          </td>
                          <td className={styles.cellMuted}>
                            {assignment.dueDate}
                          </td>
                          <td>
                            <span
                              className={`${styles.badge} ${styles.badgeSuccess}`}
                            >
                              {assignment.status}
                            </span>
                          </td>
                          <td className={styles.cellMuted}>
                            {assignment.submitted}/{assignment.total}
                          </td>
                          <td>
                            <Link
                              href={`/instructor/courses/${courseId}/assignments/${assignment.id}`}
                              className={styles.linkButton}
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Templates & Quick Actions */}
            <div className={styles.rightColumn}>
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>Course Templates</h3>
                  <button className={styles.iconButtonSmall}>
                    <LuPlus />
                  </button>
                </div>
                <div className={styles.templatesList}>
                  {templates.map((template) => (
                    <div key={template.id} className={styles.templateItem}>
                      <div className={styles.templatePreview} />
                      <div className={styles.templateInfo}>
                        <p className={styles.templateName}>{template.name}</p>
                        <p className={styles.templateDesc}>
                          {template.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <button className={styles.cardFooterButton}>
                  Browse Library
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
