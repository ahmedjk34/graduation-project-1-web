import * as yup from "yup";

export const QuizQuestionSchema = yup.object({
  question_text: yup.string().required("Question text is required"),
  question_type: yup
    .mixed<"multiple_choice" | "short_answer" | "true_false">()
    .oneOf(["multiple_choice", "short_answer", "true_false"])
    .required(),
  options: yup
    .array(yup.string())
    .required("Options must be an array")
    .default([]),
  correct_answer: yup.mixed().required("Correct answer is required"),
  points: yup.number().min(1).required("Points must be at least 1"),
  order_index: yup.number().integer().required(),
  explanation: yup.string().nullable().optional(),
});
