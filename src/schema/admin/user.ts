import * as yup from "yup";

export const createStudentSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email")
    .matches(/@stu\.najah\.edu$/, "Email must be a stu.najah.edu address"),
  password: yup
    .string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

export const createTeacherSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email")
    .matches(/@najah\.edu$/, "Email must be a najah.edu address (not stu.najah.edu)"),
  password: yup
    .string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

export const editStudentSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email")
    .matches(/@stu\.najah\.edu$/, "Email must be a stu.najah.edu address"),
  password: yup
    .string()
    .test(
      "password-length",
      "Password must be at least 6 characters",
      (value) => !value || value.length >= 6
    ),
});

export const editTeacherSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email")
    .matches(/@najah\.edu$/, "Email must be a najah.edu address (not stu.najah.edu)"),
  password: yup
    .string()
    .test(
      "password-length",
      "Password must be at least 6 characters",
      (value) => !value || value.length >= 6
    ),
});

// Legacy exports for backward compatibility (deprecated - use specific schemas)
export const createUserSchema = createStudentSchema;
export const editUserSchema = editStudentSchema;

export type CreateStudentSchema = yup.InferType<typeof createStudentSchema>;
export type CreateTeacherSchema = yup.InferType<typeof createTeacherSchema>;
export type EditStudentSchema = yup.InferType<typeof editStudentSchema>;
export type EditTeacherSchema = yup.InferType<typeof editTeacherSchema>;
