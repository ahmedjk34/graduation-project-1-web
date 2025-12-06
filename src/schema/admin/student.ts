import * as yup from "yup";

export const createStudentSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email"),
  password: yup
    .string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

export type CreateStudentSchema = yup.InferType<typeof createStudentSchema>;

export const editStudentSchema = yup.object({
  full_name: yup
    .string()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email"),
  password: yup
    .string()
    .test(
      "password-length",
      "Password must be at least 6 characters",
      (value) => !value || value.length >= 6
    ),
});

export type EditStudentSchema = yup.InferType<typeof editStudentSchema>;
