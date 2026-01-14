import * as yup from "yup";

export const resetPasswordSchema = yup.object({
  email: yup
    .string()
    .required("Email is required")
    .email("Enter a valid email")
    .matches(
      /@(stu\.)?najah\.edu$/,
      "Email must be a najah.edu or stu.najah.edu address"
    ),
  password: yup
    .string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
  confirm: yup
    .string()
    .required("Confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});

export type ResetPasswordSchema = yup.InferType<typeof resetPasswordSchema>;
