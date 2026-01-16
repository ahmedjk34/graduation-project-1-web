"use server";
import axios from "axios";
import { Message, QuestionType, RAGResponse } from "@/types";
import {
  AutoGradeSubmissionInput,
  AutoGradeSubmissionResult,
  GeneratedRAGQuiz,
} from "@/types/serviceTypes";
import { truncateText } from "@/utils/generalUtils";

const BASE_SERVER_URL = "http://localhost:5000";

//Build conversation context from message history
//Includes last 10 messages to maintain conversation flow
//Formats context to help RAG system understand conversation continuity
function buildConversationContext(
  question: string,
  conversationHistory?: Message[]
): string {
  if (!conversationHistory || conversationHistory.length === 0) {
    return question;
  }

  // BUG FIX : Take last 10 messages for context (to avoid token limits)
  const recentMessages = conversationHistory.slice(-10);

  // Build a more natural conversation context
  // Format: Include recent conversation, then the current question
  // This helps the LLM understand what was discussed before
  const contextParts: string[] = [];

  if (recentMessages.length > 0) {
    // Add context about previous conversation
    contextParts.push("Based on the following conversation context:");
    recentMessages.forEach((msg) => {
      const roleLabel = msg.role === "USER" ? "User" : "AI";
      // Truncate very long messages to avoid overwhelming the context
      const content = truncateText(msg.content, 500);
      contextParts.push(`${roleLabel}: ${content}`);
    });
    contextParts.push(""); // Empty line separator
  }

  // Add the current question
  contextParts.push(`Now answer this question: ${question}`);

  return contextParts.join("\n");
}

// This function is used to call the RAG chat endpoint with the conversation context
// topK is the number of top results to retrieve (default: 5)
// useQueryExpansion is whether to use query expansion (default: true)
// It returns a ReadableStream that streams the SSE response from the backend
export async function callRAGChatStream(
  question: string,
  conversationHistory?: Message[],
  topK: number = 5,
  useQueryExpansion: boolean = true
): Promise<ReadableStream<Uint8Array>> {
  if (!question || !question.trim()) {
    throw new Error("'question' must be a non-empty string");
  }

  // Build context-aware question
  const contextualQuestion = buildConversationContext(
    question,
    conversationHistory
  );

  // Debug: Log if we have conversation history [REMOVE LATER]
  if (conversationHistory && conversationHistory.length > 0) {
    console.log(
      `Sending question with ${conversationHistory.length} previous messages`
    );
  }

  const response = await fetch(`${BASE_SERVER_URL}/rag/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question: contextualQuestion,
      top_k: topK,
      use_query_expansion: useQueryExpansion,
    }),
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

// Returns a ReadableStream that streams the SSE response from the backend
export async function callGeneralLLMStream(
  prompt: string
): Promise<ReadableStream<Uint8Array>> {
  if (!prompt || !prompt.trim()) {
    throw new Error("'prompt' must be a non-empty string");
  }

  const response = await fetch(`${BASE_SERVER_URL}/groq/general-llm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt }),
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

// Calls the grounded generation [for now] endpoint that generated answers based on selected decks [slides]
// Returns a ReadableStream that streams the SSE response from the backend
export async function callDecksChatStream(
  question: string,
  conversationHistory: Message[],
  deckIds: string[]
): Promise<ReadableStream<Uint8Array>> {
  if (!question || !question.trim()) {
    throw new Error("'question' must be a non-empty string");
  }

  if (!deckIds || !Array.isArray(deckIds) || deckIds.length === 0) {
    throw new Error("'deckIds' must be a non-empty array of strings");
  }

  // Build context-aware question if conversationHistory is provided
  const contextualQuestion = buildConversationContext(
    question,
    conversationHistory
  );

  const response = await fetch(`${BASE_SERVER_URL}/rag/deck-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question: contextualQuestion,
      deck_ids: deckIds,
    }),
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

//Functions to deal with ai generated quizzes
export async function generateQuizFromAI(
  deckIds: string[],
  questionCounts: Record<QuestionType, number>,
  quizDescription?: string
): Promise<GeneratedRAGQuiz> {
  try {
    if (deckIds.length === 0 || !Array.isArray(deckIds)) {
      throw new Error("At least one deck ID must be provided, as an array");
    }

    // Check that all keys are valid QuestionType values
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
        typeof questionCounts[key as QuestionType] !== "number" &&
        questionCounts[key as QuestionType] < 0
      ) {
        throw new Error(`Question count for ${key} must be positive a number`);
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

//ingestion for slides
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
