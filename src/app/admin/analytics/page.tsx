"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/admin-analytics.module.css";
import {
  LuUsers,
  LuBookOpen,
  LuFileText,
  LuMessageSquare,
  LuActivity,
  LuGraduationCap,
  LuCheck,
  LuClock,
  LuChartBar,
} from "react-icons/lu";

type CoursePopularity = {
  courseId: string;
  courseCode: string;
  courseName: string;
  studentCount: number;
  assignmentCount: number;
  submissionCount: number;
  averageGrade: number | null;
};

type SubmissionTrend = {
  date: string;
  notStarted: number;
  inProgress: number;
  submitted: number;
  graded: number;
};

function parseAnalyticsResponse(data: any) {
  const overviewMetrics = {
    totalUsers: data.overviewMetrics?.total_users || 0,
    activeUsers: data.overviewMetrics?.active_users || 0,
    totalCourses: data.overviewMetrics?.total_courses || 0,
    activeCourses: data.overviewMetrics?.active_courses || 0,
    totalAssignments: data.overviewMetrics?.total_assignments || 0,
    publishedAssignments: data.overviewMetrics?.published_assignments || 0,
    totalSubmissions: data.overviewMetrics?.total_submissions || 0,
    gradedSubmissions: data.overviewMetrics?.graded_submissions || 0,
    totalChats: data.overviewMetrics?.total_chats || 0,
    totalMessages: data.overviewMetrics?.total_messages || 0,
  };

  const userEngagement = {
    dailyActive: data.userEngagement?.dailyActive || 0,
    weeklyActive: data.userEngagement?.weeklyActive || 0,
    monthlyActive: data.userEngagement?.monthlyActive || 0,
    newUsersToday: data.userEngagement?.newUsersToday || 0,
    newUsersThisWeek: data.userEngagement?.newUsersThisWeek || 0,
    newUsersThisMonth: data.userEngagement?.newUsersThisMonth || 0,
    usersByRole: {
      students: data.userEngagement?.usersByRole?.students || 0,
      instructors: data.userEngagement?.usersByRole?.instructors || 0,
      admins: data.userEngagement?.usersByRole?.admins || 0,
    },
  };

  const coursePopularity = (data.coursePopularity || []).map((course: any) => ({
    courseId: course.course_id || "",
    courseCode: course.course_code || "",
    courseName: course.course_name || "",
    studentCount: course.student_count || 0,
    assignmentCount: course.assignment_count || 0,
    submissionCount: course.submission_count || 0,
    averageGrade: course.average_grade ? Number(course.average_grade) : null,
  }));

  const submissionTrends = (data.submissionTrends || []).map((trend: any) => ({
    date: trend.date || "",
    notStarted: trend.not_started || 0,
    inProgress: trend.in_progress || 0,
    submitted: trend.submitted || 0,
    graded: trend.graded || 0,
  }));

  const submissionStatus = {
    notStarted: data.submissionStatus?.not_started || 0,
    inProgress: data.submissionStatus?.in_progress || 0,
    submitted: data.submissionStatus?.submitted || 0,
    graded: data.submissionStatus?.graded || 0,
    total: data.submissionStatus?.total || 0,
  };

  const chatStats = {
    totalChats: data.chatStats?.total_chats || 0,
    totalMessages: data.chatStats?.total_messages || 0,
    averageMessagesPerChat: data.chatStats?.average_messages_per_chat || 0,
    uniqueUsersWithChats: data.chatStats?.unique_users_with_chats || 0,
    messagesToday: data.chatStats?.messages_today || 0,
    messagesThisWeek: data.chatStats?.messages_this_week || 0,
    messagesThisMonth: data.chatStats?.messages_this_month || 0,
    userMessages: data.chatStats?.user_messages || 0,
    aiMessages: data.chatStats?.ai_messages || 0,
  };

  const courseStatus = {
    active: data.courseStatus?.active || 0,
    archived: data.courseStatus?.archived || 0,
    draft: data.courseStatus?.draft || 0,
  };

  const assignmentStatus = {
    draft: data.assignmentStatus?.draft || 0,
    published: data.assignmentStatus?.published || 0,
    closed: data.assignmentStatus?.closed || 0,
  };

  return {
    overviewMetrics,
    userEngagement,
    coursePopularity,
    submissionTrends,
    submissionStatus,
    chatStats,
    courseStatus,
    assignmentStatus,
  };
}

export default function AdminAnalytics() {
  const [isLoading, setIsLoading] = useState(true);
  const [overviewMetrics, setOverviewMetrics] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalCourses: 0,
    activeCourses: 0,
    totalAssignments: 0,
    publishedAssignments: 0,
    totalSubmissions: 0,
    gradedSubmissions: 0,
    totalChats: 0,
    totalMessages: 0,
  });
  const [userEngagement, setUserEngagement] = useState({
    dailyActive: 0,
    weeklyActive: 0,
    monthlyActive: 0,
    newUsersToday: 0,
    newUsersThisWeek: 0,
    newUsersThisMonth: 0,
    usersByRole: {
      students: 0,
      instructors: 0,
      admins: 0,
    },
  });
  const [coursePopularity, setCoursePopularity] = useState<CoursePopularity[]>(
    []
  );
  const [submissionTrends, setSubmissionTrends] = useState<SubmissionTrend[]>(
    []
  );
  const [submissionStatus, setSubmissionStatus] = useState({
    notStarted: 0,
    inProgress: 0,
    submitted: 0,
    graded: 0,
    total: 0,
  });
  const [chatStats, setChatStats] = useState({
    totalChats: 0,
    totalMessages: 0,
    averageMessagesPerChat: 0,
    uniqueUsersWithChats: 0,
    messagesToday: 0,
    messagesThisWeek: 0,
    messagesThisMonth: 0,
    userMessages: 0,
    aiMessages: 0,
  });
  const [courseStatus, setCourseStatus] = useState({
    active: 0,
    archived: 0,
    draft: 0,
  });
  const [assignmentStatus, setAssignmentStatus] = useState({
    draft: 0,
    published: 0,
    closed: 0,
  });

  useEffect(() => {
    (async function () {
      try {
        const response = await fetch("/api/admin/analytics");
        const data = await response.json();

        if (response.status !== 200) {
          throw new Error("Failed to fetch analytics data");
        }

        const parsed = parseAnalyticsResponse(data);
        setOverviewMetrics(parsed.overviewMetrics);
        setUserEngagement(parsed.userEngagement);
        setCoursePopularity(parsed.coursePopularity);
        setSubmissionTrends(parsed.submissionTrends);
        setSubmissionStatus(parsed.submissionStatus);
        setChatStats(parsed.chatStats);
        setCourseStatus(parsed.courseStatus);
        setAssignmentStatus(parsed.assignmentStatus);
      } catch (error) {
        console.error("Error fetching analytics:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const calculatePercentage = (part: number, total: number) => {
    if (total === 0) return 0;
    return ((part / total) * 100).toFixed(1);
  };

  const submissionCompletionRate = calculatePercentage(
    submissionStatus.graded,
    submissionStatus.total
  );

  const averageGrade =
    coursePopularity.length > 0
      ? coursePopularity.reduce(
          (sum, course) => sum + (course.averageGrade || 0),
          0
        ) / coursePopularity.length
      : 0;

  if (isLoading) {
    return (
      <div className={styles.page}>
        <Header />
        <main className={styles.main}>
          <div className={styles.container}>
            <div style={{ textAlign: "center", padding: "4rem" }}>
              Loading analytics...
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <h1 className={styles.title}>Analytics Dashboard</h1>
            <p className={styles.subtitle}>
              Platform usage statistics and engagement metrics
            </p>
          </header>

          {/* Overview Metrics */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Overview</h2>
            <div className={styles.metricsGrid}>
              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuUsers className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Total Users</span>
                </div>
                <div className={styles.metricValue}>
                  {overviewMetrics.totalUsers}
                </div>
                <div className={styles.metricSubtext}>
                  {overviewMetrics.activeUsers} active
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuBookOpen className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Total Courses</span>
                </div>
                <div className={styles.metricValue}>
                  {overviewMetrics.totalCourses}
                </div>
                <div className={styles.metricSubtext}>
                  {overviewMetrics.activeCourses} active
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuFileText className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Assignments</span>
                </div>
                <div className={styles.metricValue}>
                  {overviewMetrics.totalAssignments}
                </div>
                <div className={styles.metricSubtext}>
                  {overviewMetrics.publishedAssignments} published
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuCheck className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Submissions</span>
                </div>
                <div className={styles.metricValue}>
                  {overviewMetrics.totalSubmissions}
                </div>
                <div className={styles.metricSubtext}>
                  {overviewMetrics.gradedSubmissions} graded
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuMessageSquare className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Total Chats</span>
                </div>
                <div className={styles.metricValue}>
                  {overviewMetrics.totalChats}
                </div>
                <div className={styles.metricSubtext}>
                  {overviewMetrics.totalMessages} messages
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuChartBar className={styles.metricIcon} size={24} />
                  <span className={styles.metricLabel}>Avg Grade</span>
                </div>
                <div className={styles.metricValue}>
                  {averageGrade.toFixed(1)}%
                </div>
                <div className={styles.metricSubtext}>
                  {submissionCompletionRate}% completion
                </div>
              </div>
            </div>
          </section>

          {/* User Engagement */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>User Engagement</h2>
            <div className={styles.engagementGrid}>
              <div className={styles.engagementCard}>
                <h3 className={styles.engagementTitle}>Active Users</h3>
                <div className={styles.engagementMetrics}>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>Daily</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.dailyActive}
                    </span>
                  </div>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>Weekly</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.weeklyActive}
                    </span>
                  </div>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>Monthly</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.monthlyActive}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.engagementCard}>
                <h3 className={styles.engagementTitle}>New Users</h3>
                <div className={styles.engagementMetrics}>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>Today</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.newUsersToday}
                    </span>
                  </div>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>This Week</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.newUsersThisWeek}
                    </span>
                  </div>
                  <div className={styles.engagementMetric}>
                    <span className={styles.engagementLabel}>This Month</span>
                    <span className={styles.engagementValue}>
                      {userEngagement.newUsersThisMonth}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.engagementCard}>
                <h3 className={styles.engagementTitle}>Users by Role</h3>
                <div className={styles.roleBreakdown}>
                  <div className={styles.roleItem}>
                    <LuGraduationCap size={18} />
                    <span>Students</span>
                    <span className={styles.roleCount}>
                      {userEngagement.usersByRole.students}
                    </span>
                  </div>
                  <div className={styles.roleItem}>
                    <LuBookOpen size={18} />
                    <span>Instructors</span>
                    <span className={styles.roleCount}>
                      {userEngagement.usersByRole.instructors}
                    </span>
                  </div>
                  <div className={styles.roleItem}>
                    <LuUsers size={18} />
                    <span>Admins</span>
                    <span className={styles.roleCount}>
                      {userEngagement.usersByRole.admins}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Course Popularity */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Course Popularity</h2>
            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeaderRow}>
                    <th className={styles.tableHeader}>Course</th>
                    <th className={styles.tableHeader}>Students</th>
                    <th className={styles.tableHeader}>Assignments</th>
                    <th className={styles.tableHeader}>Submissions</th>
                    <th className={styles.tableHeader}>Avg Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {coursePopularity.map((course) => (
                    <tr key={course.courseId} className={styles.tableRow}>
                      <td className={styles.tableCell}>
                        <div className={styles.courseInfo}>
                          <span className={styles.courseCode}>
                            {course.courseCode}
                          </span>
                          <span className={styles.courseName}>
                            {course.courseName}
                          </span>
                        </div>
                      </td>
                      <td className={styles.tableCell}>
                        {course.studentCount}
                      </td>
                      <td className={styles.tableCell}>
                        {course.assignmentCount}
                      </td>
                      <td className={styles.tableCell}>
                        {course.submissionCount}
                      </td>
                      <td className={styles.tableCell}>
                        {course.averageGrade !== null
                          ? `${course.averageGrade.toFixed(1)}%`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Assignment Submission Trends */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Submission Trends (Last 7 Days)
            </h2>
            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeaderRow}>
                    <th className={styles.tableHeader}>Date</th>
                    <th className={styles.tableHeader}>Not Started</th>
                    <th className={styles.tableHeader}>In Progress</th>
                    <th className={styles.tableHeader}>Submitted</th>
                    <th className={styles.tableHeader}>Graded</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionTrends.map((trend, index) => (
                    <tr key={index} className={styles.tableRow}>
                      <td className={styles.tableCell}>
                        {new Date(trend.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className={styles.tableCell}>{trend.notStarted}</td>
                      <td className={styles.tableCell}>{trend.inProgress}</td>
                      <td className={styles.tableCell}>{trend.submitted}</td>
                      <td className={styles.tableCell}>{trend.graded}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Submission Status Breakdown */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Submission Status Breakdown</h2>
            <div className={styles.statusGrid}>
              <div className={styles.statusCard}>
                <div className={styles.statusHeader}>
                  <LuClock className={styles.statusIcon} size={20} />
                  <span className={styles.statusLabel}>Not Started</span>
                </div>
                <div className={styles.statusValue}>
                  {submissionStatus.notStarted}
                </div>
                <div className={styles.statusPercentage}>
                  {calculatePercentage(
                    submissionStatus.notStarted,
                    submissionStatus.total
                  )}
                  %
                </div>
              </div>

              <div className={styles.statusCard}>
                <div className={styles.statusHeader}>
                  <LuActivity className={styles.statusIcon} size={20} />
                  <span className={styles.statusLabel}>In Progress</span>
                </div>
                <div className={styles.statusValue}>
                  {submissionStatus.inProgress}
                </div>
                <div className={styles.statusPercentage}>
                  {calculatePercentage(
                    submissionStatus.inProgress,
                    submissionStatus.total
                  )}
                  %
                </div>
              </div>

              <div className={styles.statusCard}>
                <div className={styles.statusHeader}>
                  <LuFileText className={styles.statusIcon} size={20} />
                  <span className={styles.statusLabel}>Submitted</span>
                </div>
                <div className={styles.statusValue}>
                  {submissionStatus.submitted}
                </div>
                <div className={styles.statusPercentage}>
                  {calculatePercentage(
                    submissionStatus.submitted,
                    submissionStatus.total
                  )}
                  %
                </div>
              </div>

              <div className={styles.statusCard}>
                <div className={styles.statusHeader}>
                  <LuCheck className={styles.statusIcon} size={20} />
                  <span className={styles.statusLabel}>Graded</span>
                </div>
                <div className={styles.statusValue}>
                  {submissionStatus.graded}
                </div>
                <div className={styles.statusPercentage}>
                  {calculatePercentage(
                    submissionStatus.graded,
                    submissionStatus.total
                  )}
                  %
                </div>
              </div>
            </div>
          </section>

          {/* Chat/AI Usage Statistics */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Chat & AI Usage</h2>
            <div className={styles.chatGrid}>
              <div className={styles.chatCard}>
                <h3 className={styles.chatTitle}>Overview</h3>
                <div className={styles.chatMetrics}>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>Total Chats</span>
                    <span className={styles.chatValue}>
                      {chatStats.totalChats}
                    </span>
                  </div>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>Total Messages</span>
                    <span className={styles.chatValue}>
                      {chatStats.totalMessages}
                    </span>
                  </div>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>Avg Messages/Chat</span>
                    <span className={styles.chatValue}>
                      {chatStats.averageMessagesPerChat}
                    </span>
                  </div>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>Active Users</span>
                    <span className={styles.chatValue}>
                      {chatStats.uniqueUsersWithChats}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.chatCard}>
                <h3 className={styles.chatTitle}>Recent Activity</h3>
                <div className={styles.chatMetrics}>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>Today</span>
                    <span className={styles.chatValue}>
                      {chatStats.messagesToday} messages
                    </span>
                  </div>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>This Week</span>
                    <span className={styles.chatValue}>
                      {chatStats.messagesThisWeek} messages
                    </span>
                  </div>
                  <div className={styles.chatMetric}>
                    <span className={styles.chatLabel}>This Month</span>
                    <span className={styles.chatValue}>
                      {chatStats.messagesThisMonth} messages
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.chatCard}>
                <h3 className={styles.chatTitle}>Message Distribution</h3>
                <div className={styles.messageDistribution}>
                  <div className={styles.messageItem}>
                    <span>User Messages</span>
                    <span className={styles.messageCount}>
                      {chatStats.userMessages}
                    </span>
                  </div>
                  <div className={styles.messageItem}>
                    <span>AI Messages</span>
                    <span className={styles.messageCount}>
                      {chatStats.aiMessages}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Course & Assignment Status */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Course & Assignment Status</h2>
            <div className={styles.statusOverviewGrid}>
              <div className={styles.statusOverviewCard}>
                <h3 className={styles.statusOverviewTitle}>Courses</h3>
                <div className={styles.statusOverviewList}>
                  <div className={styles.statusOverviewItem}>
                    <span>Active</span>
                    <span className={styles.statusOverviewValue}>
                      {courseStatus.active}
                    </span>
                  </div>
                  <div className={styles.statusOverviewItem}>
                    <span>Archived</span>
                    <span className={styles.statusOverviewValue}>
                      {courseStatus.archived}
                    </span>
                  </div>
                  <div className={styles.statusOverviewItem}>
                    <span>Draft</span>
                    <span className={styles.statusOverviewValue}>
                      {courseStatus.draft}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.statusOverviewCard}>
                <h3 className={styles.statusOverviewTitle}>Assignments</h3>
                <div className={styles.statusOverviewList}>
                  <div className={styles.statusOverviewItem}>
                    <span>Draft</span>
                    <span className={styles.statusOverviewValue}>
                      {assignmentStatus.draft}
                    </span>
                  </div>
                  <div className={styles.statusOverviewItem}>
                    <span>Published</span>
                    <span className={styles.statusOverviewValue}>
                      {assignmentStatus.published}
                    </span>
                  </div>
                  <div className={styles.statusOverviewItem}>
                    <span>Closed</span>
                    <span className={styles.statusOverviewValue}>
                      {assignmentStatus.closed}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
