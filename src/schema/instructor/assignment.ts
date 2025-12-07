import * as yup from "yup";

export const createAssignmentSchema = yup.object({
  title: yup
    .string()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters"),
  description: yup.string().nullable().notRequired(),
  instructions: yup.string().nullable().notRequired(),
  due_date: yup
    .string()
    .required("Due date is required")
    .test(
      "is-valid-date",
      "Please select a valid due date",
      (value) => !!value && !isNaN(Date.parse(value))
    ),
  max_points: yup
    .number()
    .typeError("Max points must be a number")
    .required("Max points are required")
    .min(1, "Max points must be at least 1"),
  status: yup
    .string()
    .oneOf(["draft", "published", "closed"], "Invalid status")
    .required("Status is required"),
  template_id: yup.string().nullable().notRequired().trim(),
  attachment_url: yup.string().nullable().notRequired(),
});

export type CreateAssignmentSchema = yup.InferType<
  typeof createAssignmentSchema
>;
