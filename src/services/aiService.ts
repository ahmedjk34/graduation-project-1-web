import axios from "axios";

const BASE_SERVER_URL = "http://localhost:5000";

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
