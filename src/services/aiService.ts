"use server";
import axios from "axios";
import { Message, QuestionType, RAGResponse } from "@/types";
import {
  AutoGradeSubmissionInput,
  AutoGradeSubmissionResult,
  GeneratedRAGQuiz,
} from "@/types/serviceTypes";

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
      const content =
        msg.content.length > 500
          ? msg.content.substring(0, 500) + "..."
          : msg.content;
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
// It returns the RAG response with answer, sources, and used queries
export async function callRAGChat(
  question: string,
  conversationHistory?: Message[],
  topK: number = 5,
  useQueryExpansion: boolean = true
): Promise<RAGResponse> {
  if (!question || !question.trim()) {
    throw new Error("'question' must be a non-empty string");
  }

  try {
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

    const response = await axios.post(`${BASE_SERVER_URL}/rag/chat`, {
      question: contextualQuestion,
      top_k: topK,
      use_query_expansion: useQueryExpansion,
    });

    if (response.data && response.data.answer) {
      return {
        answer: response.data.answer,
        question: response.data.question || question,
        sources: response.data.sources || [],
        used_queries: response.data.used_queries || [],
      };
    }

    throw new Error("Invalid response format from RAG server");
  } catch (error) {
    // Fallback to general LLM if RAG fails
    if (axios.isAxiosError(error) && error.response?.status !== 200) {
      console.warn(
        "RAG chat failed, falling back to general LLM:",
        error.message
      );
      const fallbackAnswer = await callGeneralLLM(question);
      return {
        answer: fallbackAnswer,
        question,
        sources: [],
        used_queries: [question],
      };
    }
    throw new Error(
      `Failed to call RAG chat: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

export async function callGeneralLLM(prompt: string): Promise<string> {
  if (!prompt || !prompt.trim()) {
    throw new Error("'prompt' must be a non-empty string");
  }
  try {
    const response = await axios.post(`${BASE_SERVER_URL}/groq/general-llm`, {
      prompt,
    });
    if (response.data && typeof response.data.answer === "string") {
      return response.data.answer;
    }
    throw new Error("No answer returned from LLM");
  } catch (error) {
    throw new Error(
      `Failed to call LLM: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// Calls the grounded generation [for now] endpoint that generated answers based on selected decks [slides]
export async function callDecksChat(
  question: string,
  conversationHistory: Message[],
  deckIds: string[]
): Promise<any> {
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

  try {
    const response = await axios.post(`${BASE_SERVER_URL}/rag/deck-chat`, {
      question: contextualQuestion,
      deck_ids: deckIds,
    });

    if (response.data && response.data.answer) {
      return response.data;
    }
  } catch (error) {
    throw new Error(
      `Failed to call Decks chat: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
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
