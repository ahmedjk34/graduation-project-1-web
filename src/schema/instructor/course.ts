import * as yup from "yup";
import { CourseStatus } from "@/types";

export const createCourseSchema = yup.object({
  code: yup
    .string()
    .required("Course code is required")
    .min(2, "Course code must be at least 2 characters")
    .max(20, "Course code must be at most 20 characters")
    .matches(/^[A-Z0-9\s-]+$/, "Course code can only contain uppercase letters, numbers, spaces, and hyphens"),
  name: yup
    .string()
    .required("Course name is required")
    .min(3, "Course name must be at least 3 characters")
    .max(200, "Course name must be at most 200 characters"),
  description: yup.string().nullable().notRequired().max(1000, "Description must be at most 1000 characters"),
  semester: yup.string().nullable().notRequired().max(50, "Semester must be at most 50 characters"),
  status: yup
    .string()
    .oneOf<CourseStatus>(["active", "archived", "draft"], "Invalid status")
    .required("Status is required"),
});

export type CreateCourseSchema = yup.InferType<typeof createCourseSchema>;

export const editCourseSchema = createCourseSchema;
export type EditCourseSchema = yup.InferType<typeof editCourseSchema>;

