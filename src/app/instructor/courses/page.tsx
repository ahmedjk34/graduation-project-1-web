"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import styles from "@/styles/instructor-courses.module.css";
import {
  LuSearch,
  LuPlus,
  LuBook,
  LuUsers,
  LuFileText,
  LuChevronRight,
} from "react-icons/lu";
import { Course } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function InstructorCourses() {
  const [courses, setCourses] = useState<Course[]>([]);

  const [search, setSearch] = useState("");

  //https://www.youtube.com/watch?v=E1cklb4aeXA [this video was one of my favs, I always remember it when i need to filter :) ]

  const filteredCourses = courses.filter(
    (course) =>
      course.name.toLowerCase().includes(search.toLowerCase()) ||
      course.code.toLowerCase().includes(search.toLowerCase())
  );

  const { user } = useAuth();
  const instructorId = user?.id || null;

  useEffect(() => {
    if (!instructorId) return;
    
    (async function () {
      try {
        const response = await fetch(
          `/api/instructor/courses?instructorId=${instructorId}`
        );
        const data = await response.json();

        console.log("Courses data:", data);

        if (response.status !== 200) {
          throw new Error("Failed to fetch dashboard data");
        }
        setCourses(data);
      } catch (error) {
        console.error("Error fetching courses:", error);
      }
    })();
  }, [instructorId]);

  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>Your Courses</h1>
              <p className={styles.subtitle}>
                Manage your curriculum and student cohorts.
              </p>
            </div>
            <button className={styles.createButton}>
              <LuPlus size={20} />
              <span>New Course</span>
            </button>
          </div>

          <div className={styles.controls}>
            <div className={styles.searchWrapper}>
              <LuSearch className={styles.searchIcon} size={18} />
              <input
                type="text"
                placeholder="Search courses by name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeaderRow}>
                    <th className={`${styles.tableHeader} ${styles.alignLeft}`}>
                      Course
                    </th>
                    <th
                      className={`${styles.tableHeader} ${styles.alignCenter}`}
                    >
                      Semester
                    </th>
                    <th
                      className={`${styles.tableHeader} ${styles.alignCenter}`}
                    >
                      Stats
                    </th>
                    <th
                      className={`${styles.tableHeader} ${styles.alignRight}`}
                    ></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id} className={styles.tableRow}>
                      <td className={`${styles.tableCell} ${styles.alignLeft}`}>
                        <div className={styles.courseCell}>
                          <div className={styles.courseIcon}>
                            <LuBook size={20} />
                          </div>
                          <div>
                            <p className={styles.courseName}>{course.name}</p>
                            <span className={styles.courseCode}>
                              {course.code}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td
                        className={`${styles.tableCell} ${styles.alignCenter}`}
                      >
                        <span className={styles.semesterBadge}>
                          {course.semester}
                        </span>
                      </td>
                      <td
                        className={`${styles.tableCell} ${styles.alignCenter}`}
                      >
                        <div className={styles.statsGroup}>
                          <div className={styles.statItem} title="Students">
                            <LuUsers size={16} />
                            <span>{course.student_count}</span>
                          </div>
                          <div className={styles.statItem} title="Assignments">
                            <LuFileText size={16} />
                            <span>{course.total_assignments}</span>
                          </div>
                        </div>
                      </td>
                      <td
                        className={`${styles.tableCell} ${styles.alignRight}`}
                      >
                        <Link
                          href={`/instructor/courses/${course.id}`}
                          className={styles.actionButton}
                        >
                          <span>Open</span>
                          <LuChevronRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
