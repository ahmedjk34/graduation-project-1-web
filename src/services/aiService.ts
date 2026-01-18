"use server";
import axios from "axios";
import { Message, QuestionType, RAGResponse } from "@/types";
import {
  AutoGradeSubmissionInput,
  AutoGradeSubmissionResult,
  GeneratedRAGQuiz,
} from "@/types/serviceTypes";

const BASE_SERVER_URL = "http://localhost:5000";

// Convert messages to backend format
function convertMessagesForBackend(messages: (Message | {role: "USER" | "AI", content: string})[]): Array<{role: "user" | "assistant", content: string}> {
  return messages.map(msg => ({
    role: msg.role === "USER" ? "user" : "assistant",
    content: msg.content
  }));
}

// This function is used to call the RAG chat endpoint with conversation history
// topK is the number of top results to retrieve (default: 5)
// useQueryExpansion is whether to use query expansion (default: true)
// sessionId enables backend conversation management (optional)
// It returns a ReadableStream that streams the SSE response from the backend
export async function callRAGChatStream(
  question: string,
  conversationHistory?: Message[],
  topK: number = 5,
  useQueryExpansion: boolean = true,
  sessionId?: string
): Promise<ReadableStream<Uint8Array>> {
  if (!question || !question.trim()) {
    throw new Error("'question' must be a non-empty string");
  }

  const requestBody: any = {
    top_k: topK,
    use_query_expansion: useQueryExpansion,
  };

  if (conversationHistory && conversationHistory.length > 0) {
    const fullConversation = [
      ...conversationHistory,
      { role: "USER" as const, content: question, created_at: new Date().toISOString() }
    ];
    requestBody.messages = convertMessagesForBackend(fullConversation);
  } else {
    requestBody.question = question;
  }

  if (sessionId) {
    requestBody.session_id = sessionId;
  }

  const response = await fetch(`${BASE_SERVER_URL}/rag/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(
      `RAG chat failed: ${response.status} ${response.statusText}`
    );
  }

  if (!response.body) {
    throw new Error("Response body is null");
  }

  return response.body;
}

export async function callGeneralLLMStream(
  prompt: string,
  conversationHistory?: Message[],
  sessionId?: string
): Promise<ReadableStream<Uint8Array>> {
  if (!prompt || !prompt.trim()) {
    throw new Error("'prompt' must be a non-empty string");
  }

  const requestBody: any = {};

  if (conversationHistory && conversationHistory.length > 0) {
    const fullConversation = [
      ...conversationHistory,
      { role: "USER" as const, content: prompt, created_at: new Date().toISOString() }
    ];
    requestBody.messages = convertMessagesForBackend(fullConversation);
  } else {
    requestBody.prompt = prompt;
  }

  if (sessionId) {
    requestBody.session_id = sessionId;
  }

  const response = await fetch(`${BASE_SERVER_URL}/groq/general-llm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(
      `General LLM failed: ${response.status} ${response.statusText}`
    );
  }

  if (!response.body) {
    throw new Error("Response body is null");
  }

  return response.body;
}

// Calls the grounded generation endpoint that generates answers based on selected decks [slides]
// Returns a ReadableStream that streams the SSE response from the backend
export async function callDecksChatStream(
  question: string,
  conversationHistory: Message[],
  deckIds: string[],
  sessionId?: string
): Promise<ReadableStream<Uint8Array>> {
  if (!question || !question.trim()) {
    throw new Error("'question' must be a non-empty string");
  }

  if (!deckIds || !Array.isArray(deckIds) || deckIds.length === 0) {
    throw new Error("'deckIds' must be a non-empty array of strings");
  }

  const requestBody: any = {
    deck_ids: deckIds,
  };

  if (conversationHistory && conversationHistory.length > 0) {
    const fullConversation = [
      ...conversationHistory,
      { role: "USER" as const, content: question, created_at: new Date().toISOString() }
    ];
    requestBody.messages = convertMessagesForBackend(fullConversation);
  } else {
    requestBody.question = question;
  }

  if (sessionId) {
    requestBody.session_id = sessionId;
  }

  const response = await fetch(`${BASE_SERVER_URL}/rag/deck-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(
      `Decks chat failed: ${response.status} ${response.statusText}`
    );
  }

  if (!response.body) {
    throw new Error("Response body is null");
  }

  return response.body;
}

// Functions for AI-generated quizzes
export async function generateQuizFromAI(
  deckIds: string[],
  questionCounts: Record<QuestionType, number>,
  quizDescription?: string
): Promise<GeneratedRAGQuiz> {
  try {
    if (deckIds.length === 0 || !Array.isArray(deckIds)) {
      throw new Error("At least one deck ID must be provided, as an array");
    }

    const validTypes: string[] = [
      "multiple_choice",
      "true_false",
      "short_answer",
    ];

    for (const key of Object.keys(questionCounts)) {
      if (!validTypes.includes(key)) {
        throw new Error(`Invalid question type: ${key}`);
      }
      if (
        typeof questionCounts[key as QuestionType] !== "number" ||
        questionCounts[key as QuestionType] < 0
      ) {
        throw new Error(`Question count for ${key} must be a positive number`);
      }
    }

    const response = await axios.post(`${BASE_SERVER_URL}/rag/generate-quiz`, {
      deck_ids: deckIds,
      question_counts: questionCounts,
      quiz_description: quizDescription ?? "",
    });

    if (response.data) {
      return response.data as GeneratedRAGQuiz;
    }

    throw new Error("Invalid response format from quiz generation endpoint");
  } catch (error) {
    throw new Error(
      `Failed to generate quiz from AI: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// Slide deck ingestion
export async function ingestSlideDeck(
  file: File,
  fileType: "pdf" | "pptx"
): Promise<{
  deck_id: string;
  slides_processed: number;
  metadata: Record<string, any>;
}> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("file_type", fileType);

    const response = await axios.post(
      `${BASE_SERVER_URL}/rag/ingest-slides`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    if (response.data && response.status === 200) {
      const { deck_id, slides_processed, ...metadata } = response.data;
      return {
        deck_id,
        slides_processed,
        metadata,
      };
    }

    throw new Error("Invalid response format from slide ingestion endpoint");
  } catch (error) {
    throw new Error(
      `Failed to ingest slide deck: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// Regular PDF ingestion (books/notes)
export async function ingestPdfDocument(
  file: File
): Promise<Record<string, any>> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await axios.post(`${BASE_SERVER_URL}/rag/ingest`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (response.data) {
      return response.data as Record<string, any>;
    }

    throw new Error("Invalid response format from PDF ingestion endpoint");
  } catch (error) {
    throw new Error(
      `Failed to ingest PDF document: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

export async function autoGradeAssignmentSubmission(
  input: AutoGradeSubmissionInput
): Promise<AutoGradeSubmissionResult> {
  try {
    if (!input.submission_id || !input.submission_id.trim()) {
      throw new Error("'submission_id' must be a non-empty string");
    }

    if (
      typeof input.max_points !== "number" ||
      !Number.isFinite(input.max_points)
    ) {
      throw new Error("'max_points' must be a valid number");
    }

    const response = await axios.post(`${BASE_SERVER_URL}/autograde/grade`, {
      assignment_attachment_url: input.assignment_attachment_url,
      max_points: input.max_points,
      description: input.description,
      instructions: input.instructions,
      submission_id: input.submission_id,
      content: input.content,
      submission_attachment_url: input.submission_attachment_url,
    });

    if (
      response.data &&
      response.data.grade !== undefined &&
      response.data.feedback !== undefined
    ) {
      return response.data as AutoGradeSubmissionResult;
    }

    throw new Error("Invalid response format from auto-grade endpoint");
  } catch (error) {
    throw new Error(
      `Failed to auto-grade submission: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
