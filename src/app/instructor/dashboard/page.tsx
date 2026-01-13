"use client";

import Link from "next/link";
import { Carousel } from "@/components/ui/Carousel";
import { CourseCard } from "@/components/ui/CourseCard";
import courseCardStyles from "@/components/ui/CourseCard.module.css";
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
  LuArrowRight,
} from "react-icons/lu";
import axios from "axios";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { ActivityLogEntry, Assignment, Course } from "@/types";
import { formatDate, formatTime } from "@/utils/generalUtils";
import { useAuth } from "@/context/AuthContext";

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

  const mainColumnRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const instructorId = user?.id || null;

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
    if (!instructorId) return;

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
  }, [instructorId]);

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
    };

    const timer = setTimeout(updateLayout, 100);
    window.addEventListener("resize", updateLayout);
    return () => {
      window.removeEventListener("resize", updateLayout);
      clearTimeout(timer);
    };
  }, [isLoading, courses.length, assignments.length]);

  return (
    <div className={styles.page}>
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
              <Carousel
                title={<h2 className={styles.sectionTitle}>Active Courses</h2>}
                actions={
                  <Link
                    href="/instructor/courses"
                    className={styles.viewAllLink}
                  >
                    View All <LuArrowRight size={16} />
                  </Link>
                }
                itemCount={courses.length}
                isLoading={isLoading}
                scrollStep={340}
              >
                {courses.map((course) => (
                  <CourseCard
                    key={course.id}
                    variant="instructor"
                    code={course.code}
                    name={course.name}
                    href={`/instructor/courses/${course.id}`}
                    studentCount={course.student_count ?? 0}
                    assignmentCount={course.total_assignments ?? 0}
                  />
                ))}
                {courses.length === 0 && !isLoading && (
                  <div className={styles.emptyState}>
                    <LuBookOpen size={48} />
                    <p>No active courses found.</p>
                  </div>
                )}
              </Carousel>

              {/* Needs Review */}
              <Carousel
                title={
                  <div className={styles.titleWrapper}>
                    <h2 className={styles.sectionTitle}>Needs Review</h2>
                    {assignments.length > 0 && (
                      <span className={styles.countBadge}>
                        {assignments.length}
                      </span>
                    )}
                  </div>
                }
                actions={
                  <Link
                    href="/instructor/submissions"
                    className={styles.viewAllLink}
                  >
                    View All <LuArrowRight size={16} />
                  </Link>
                }
                itemCount={assignments.length}
                isLoading={isLoading}
                scrollStep={340}
              >
                {assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className={`${courseCardStyles.courseCard} ${courseCardStyles.assignmentCard}`}
                  >
                    <div className={courseCardStyles.courseBanner}>
                      <div className={courseCardStyles.courseBannerOverlay} />
                      <span className={courseCardStyles.dueTag}>
                        Due {formatDate(assignment.due_date)}
                      </span>
                    </div>
                    <div className={courseCardStyles.courseBody}>
                      <h3 className={courseCardStyles.courseName}>
                        {assignment.title}
                      </h3>
                      <p className={courseCardStyles.assignmentCourseCode}>
                        {assignment.course_code ?? "Unknown Course"}
                      </p>
                      <div className={courseCardStyles.courseStats}>
                        <div
                          className={`${courseCardStyles.courseStatItem} ${courseCardStyles.urgentStat}`}
                        >
                          <LuTriangle size={14} />
                          <span>{assignment.ungraded_count ?? 0} Ungraded</span>
                        </div>
                      </div>
                      <div className={courseCardStyles.courseFooter}>
                        <Link
                          href={`/instructor/courses/${assignment.course_id}/assignments/${assignment.id}`}
                          className={`${courseCardStyles.actionButton} ${courseCardStyles.actionButtonGrade}`}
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
              </Carousel>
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
    </div>
  );
}
