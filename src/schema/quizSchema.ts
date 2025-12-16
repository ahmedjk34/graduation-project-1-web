import * as yup from "yup";

export const QuizQuestionSchema = yup.object({
  question_text: yup.string().required("Question text is required"),
  question_type: yup
    .mixed<"multiple_choice" | "short_answer" | "true_false">()
    .oneOf(["multiple_choice", "short_answer", "true_false"])
    .required(),
  options: yup.array(yup.string()).optional(),
  correct_answer: yup.mixed().required(),
  points: yup.number().min(0).required(),
  order_index: yup.number().integer().required(),
  explanation: yup.string().nullable().optional(),
});
