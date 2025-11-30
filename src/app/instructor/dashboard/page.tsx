"use client";

import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-dashboard.module.css";
import {
  LuBookOpen,
  LuActivity,
  LuUsers,
  LuLayoutDashboard,
  LuCalendar,
  LuClock,
  LuCheck,
  LuTriangle,
  LuChevronLeft,
  LuChevronRight,
  LuArrowRight,
} from "react-icons/lu";
import axios from "axios";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { ActivityLogEntry, Assignment, Course } from "@/types";

type DashboardData = {
  activeCourses: Course[];
  assignments: Assignment[];
  activities: ActivityLogEntry[];
};

export default function InstructorDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [activityHeight, setActivityHeight] = useState<number | undefined>(
    undefined
  );
  const [showCoursesArrows, setShowCoursesArrows] = useState(false);
  const [showAssignmentsArrows, setShowAssignmentsArrows] = useState(false);

  const coursesRef = useRef<HTMLDivElement>(null);
  const assignmentsRef = useRef<HTMLDivElement>(null);
  const mainColumnRef = useRef<HTMLDivElement>(null);

  const instructorId = "4db83b82-a4dc-4f36-8542-39295d6fbc5d";

  const courses = dashboardData?.activeCourses ?? [];
  const assignments = dashboardData?.assignments ?? [];
  const activity = dashboardData?.activities ?? [];

  const totalStudents = courses.reduce(
    (acc, curr) => acc + (curr.student_count ?? 0),
    0
  );
  const pendingReviews = assignments.reduce(
    (acc, curr) => acc + (curr.ungraded_count ?? 0),
    0
  );
  const activeCoursesCount = courses.length;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get("/api/instructor/dashboard", {
          headers: { "Content-Type": "application/json" },
          params: { instructorId },
        });
        if (response.status === 200) {
          setDashboardData(response.data);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // https://www.geeksforgeeks.org/reactjs/difference-between-useeffect-and-uselayouteffect-hook-in-reactjs/
  // Main purprose is to read layout and set a dynamic height to the activity panel, so the design looks good
  useLayoutEffect(() => {
    if (isLoading) return;

    const updateLayout = () => {
      // Match sidebar height to main column on desktop
      if (window.innerWidth >= 1200 && mainColumnRef.current) {
        setActivityHeight(mainColumnRef.current.offsetHeight);
      } else {
        setActivityHeight(undefined);
      }

      // Check if carousels need arrows
      if (coursesRef.current) {
        setShowCoursesArrows(
          coursesRef.current.scrollWidth > coursesRef.current.clientWidth
        );
      }
      if (assignmentsRef.current) {
        setShowAssignmentsArrows(
          assignmentsRef.current.scrollWidth >
            assignmentsRef.current.clientWidth
        );
      }
    };

    const timer = setTimeout(updateLayout, 100);
    window.addEventListener("resize", updateLayout);
    return () => {
      window.removeEventListener("resize", updateLayout);
      clearTimeout(timer);
    };
  }, [isLoading, courses.length, assignments.length]);

  const scrollCarousel = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: "left" | "right"
  ) => {
    if (ref.current) {
      ref.current.scrollBy({
        left: direction === "left" ? -340 : 340,
        behavior: "smooth",
      });
    }
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "No date";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (dateString?: string | null) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>
          {/* Header */}
          <header className={styles.header}>
            <div className={styles.headerContent}>
              <div className={styles.greetingWrapper}>
                <div className={styles.iconBox}>
                  <LuLayoutDashboard size={28} />
                </div>
                <div>
                  <h1 className={styles.title}>Instructor Dashboard</h1>
                  <p className={styles.subtitle}>
                    Overview of your courses, students, and pending tasks.
                  </p>
                </div>
              </div>
              <div className={styles.headerActions}>
                <span className={styles.dateBadge}>
                  <LuCalendar size={14} />
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>
          </header>

          {/* Stats */}
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconStudents}`}>
                <LuUsers size={20} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Total Students</span>
                <span className={styles.statValue}>{totalStudents}</span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconCourses}`}>
                <LuBookOpen size={20} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Active Courses</span>
                <span className={styles.statValue}>{activeCoursesCount}</span>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconPending}`}>
                <LuClock size={20} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Pending Reviews</span>
                <span className={styles.statValue}>{pendingReviews}</span>
              </div>
            </div>
          </section>

          {/* Main Content */}
          <div className={styles.contentLayout}>
            <div className={styles.mainColumn} ref={mainColumnRef}>
              {/* Active Courses */}
              <section className={styles.carouselSection}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>Active Courses</h2>
                  <div className={styles.carouselControls}>
                    {showCoursesArrows && (
                      <>
                        <button
                          onClick={() => scrollCarousel(coursesRef, "left")}
                          className={styles.carouselButton}
                          aria-label="Scroll left"
                        >
                          <LuChevronLeft size={20} />
                        </button>
                        <button
                          onClick={() => scrollCarousel(coursesRef, "right")}
                          className={styles.carouselButton}
                          aria-label="Scroll right"
                        >
                          <LuChevronRight size={20} />
                        </button>
                      </>
                    )}
                    <Link
                      href="/instructor/courses"
                      className={styles.viewAllLink}
                    >
                      View All <LuArrowRight size={16} />
                    </Link>
                  </div>
                </div>
                <div className={styles.carouselContainer} ref={coursesRef}>
                  {courses.map((course) => (
                    <div key={course.id} className={styles.courseCard}>
                      <div className={styles.courseBanner}>
                        <div className={styles.courseBannerOverlay} />
                        <span className={styles.courseCodeTag}>
                          {course.code}
                        </span>
                      </div>
                      <div className={styles.courseBody}>
                        <h3 className={styles.courseName}>{course.name}</h3>
                        <div className={styles.courseStats}>
                          <div className={styles.courseStatItem}>
                            <LuUsers size={14} />
                            <span>{course.student_count ?? 0} Students</span>
                          </div>
                          <div className={styles.courseStatItem}>
                            <LuBookOpen size={14} />
                            <span>
                              {course.total_assignments ?? 0} Assignments
                            </span>
                          </div>
                        </div>
                        <div className={styles.courseFooter}>
                          <Link
                            href={`/instructor/courses/${course.id}`}
                            className={styles.manageButton}
                          >
                            Manage Course
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                  {courses.length === 0 && !isLoading && (
                    <div className={styles.emptyState}>
                      <LuBookOpen size={48} />
                      <p>No active courses found.</p>
                    </div>
                  )}
                </div>
              </section>

              {/* Needs Review */}
              <section className={styles.carouselSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.titleWrapper}>
                    <h2 className={styles.sectionTitle}>Needs Review</h2>
                    {assignments.length > 0 && (
                      <span className={styles.countBadge}>
                        {assignments.length}
                      </span>
                    )}
                  </div>
                  <div className={styles.carouselControls}>
                    {showAssignmentsArrows && (
                      <>
                        <button
                          onClick={() => scrollCarousel(assignmentsRef, "left")}
                          className={styles.carouselButton}
                          aria-label="Scroll left"
                        >
                          <LuChevronLeft size={20} />
                        </button>
                        <button
                          onClick={() =>
                            scrollCarousel(assignmentsRef, "right")
                          }
                          className={styles.carouselButton}
                          aria-label="Scroll right"
                        >
                          <LuChevronRight size={20} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className={styles.carouselContainer} ref={assignmentsRef}>
                  {assignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      className={`${styles.courseCard} ${styles.assignmentCard}`}
                    >
                      <div
                        className={`${styles.courseBanner} ${styles.assignmentBanner}`}
                      >
                        <div className={styles.courseBannerOverlay} />
                        <span className={styles.dueTag}>
                          Due {formatDate(assignment.due_date)}
                        </span>
                      </div>
                      <div className={styles.courseBody}>
                        <h3 className={styles.courseName}>
                          {assignment.title}
                        </h3>
                        <p className={styles.assignmentCourseCode}>
                          {assignment.course_code ?? "Unknown Course"}
                        </p>
                        <div className={styles.courseStats}>
                          <div
                            className={`${styles.courseStatItem} ${styles.urgentStat}`}
                          >
                            <LuTriangle size={14} />
                            <span>
                              {assignment.ungraded_count ?? 0} Ungraded
                            </span>
                          </div>
                        </div>
                        <div className={styles.courseFooter}>
                          <Link
                            href={`/instructor/courses/${assignment.course_id}/assignments/${assignment.id}`}
                            className={`${styles.manageButton} ${styles.gradeButton}`}
                          >
                            Grade Now
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                  {assignments.length === 0 && !isLoading && (
                    <div className={styles.emptyState}>
                      <LuCheck size={48} />
                      <p>All assignments graded!</p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Activity Sidebar */}
            <aside
              className={styles.sidebarColumn}
              style={activityHeight ? { height: `${activityHeight}px` } : {}}
            >
              <div className={styles.sidebarCard}>
                <div className={styles.sidebarHeader}>
                  <div className={styles.sidebarTitleWrapper}>
                    <LuActivity
                      className={styles.sidebarIconActivity}
                      size={18}
                    />
                    <h2 className={styles.sidebarTitle}>Recent Activity</h2>
                  </div>
                </div>
                <div className={styles.activityFeedScroll}>
                  <div className={styles.activityFeed}>
                    {activity.map((item, idx) => (
                      <div key={idx} className={styles.activityItem}>
                        <div className={styles.activityTimeline}>
                          <div className={styles.activityDot} />
                          {idx !== activity.length - 1 && (
                            <div className={styles.activityLine} />
                          )}
                        </div>
                        <div className={styles.activityContent}>
                          <p className={styles.activityText}>
                            {item.description}
                          </p>
                          <div className={styles.activityMeta}>
                            <span className={styles.activityTime}>
                              {formatDate(item.created_at)} •{" "}
                              {formatTime(item.created_at)}
                            </span>
                            {item.course_code && (
                              <span className={styles.activityCourseBadge}>
                                {item.course_code}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {activity.length === 0 && !isLoading && (
                      <div className={styles.sidebarEmpty}>
                        <p>No recent activity.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
