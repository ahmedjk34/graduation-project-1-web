import * as yup from "yup";
import { ModuleType, ModuleStatus } from "@/types";

export const createModuleSchema = yup.object({
  title: yup
    .string()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters"),
  type: yup
    .string()
    .oneOf<ModuleType>(
      ["Lecture", "Lab", "Quiz", "Assignment", "Slides"],
      "Invalid module type"
    )
    .required("Module type is required"),
  status: yup
    .string()
    .oneOf<ModuleStatus>(["Published", "Draft"], "Invalid status")
    .required("Status is required"),
  content: yup.string().nullable().notRequired(),
  attachment_url: yup.string().nullable().notRequired(),
  // For Quiz
  starts_at: yup.string().nullable().notRequired(),
  ends_at: yup.string().nullable().notRequired(),
  // For Lab
  template_id: yup.string().nullable().notRequired().trim(),
  // For Quiz - question counts
  multiple_choice_count: yup.number().min(0).nullable().notRequired(),
  true_false_count: yup.number().min(0).nullable().notRequired(),
  short_answer_count: yup.number().min(0).nullable().notRequired(),
});

export type CreateModuleSchema = yup.InferType<typeof createModuleSchema>;

export const editModuleSchema = createModuleSchema;
export type EditModuleSchema = yup.InferType<typeof editModuleSchema>;
