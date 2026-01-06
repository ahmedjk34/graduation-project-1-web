import Link from "next/link";
import { LuBookOpen, LuUsers } from "react-icons/lu";
import styles from "./CourseCard.module.css";

type BaseCourseCardProps = {
  code: string;
  name: string;
  href: string;
  actionLabel?: string;
};

type InstructorCourseCardProps = BaseCourseCardProps & {
  variant: "instructor";
  studentCount?: number | null;
  assignmentCount?: number | null;
};

type StudentCourseCardProps = BaseCourseCardProps & {
  variant: "student";
  progress?: number | null;
};

export type CourseCardProps =
  | InstructorCourseCardProps
  | StudentCourseCardProps;

export function CourseCard(props: CourseCardProps) {
  const isInstructor = props.variant === "instructor";
  const cardClassName = `${styles.courseCard} ${
    isInstructor ? styles.courseCardInstructor : styles.courseCardStudent
  }`;

  const progressValue =
    props.variant === "student"
      ? Math.max(0, Math.min(100, props.progress ?? 0))
      : 0;

  const actionLabel =
    props.actionLabel ?? (isInstructor ? "Manage Course" : "Open Course");

  return (
    <div className={cardClassName}>
      <div className={styles.courseBanner}>
        <div className={styles.courseBannerOverlay} />
        <span className={styles.courseCodeTag}>{props.code}</span>
      </div>
      <div className={styles.courseBody}>
        <h3 className={styles.courseName}>{props.name}</h3>
        {props.variant === "instructor" ? (
          <div className={styles.courseStats}>
            <div className={styles.courseStatItem}>
              <LuUsers size={14} />
              <span>{props.studentCount ?? 0} Students</span>
            </div>
            <div className={styles.courseStatItem}>
              <LuBookOpen size={14} />
              <span>{props.assignmentCount ?? 0} Assignments</span>
            </div>
          </div>
        ) : (
          <div className={styles.progressRow}>
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: `${progressValue}%` }}
              />
            </div>
            <span className={styles.progressText}>{progressValue}%</span>
          </div>
        )}
        <div className={styles.courseFooter}>
          <Link href={props.href} className={styles.actionButton}>
            {actionLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
