import { generateQuizFromAI } from "@/services/aiService";
import { NextRequest, NextResponse } from "next/server";

//All this endpoint does is generate the quizes
//Techincally could have made it a service function, but to use this in mobile too will make this a route
export async function POST(request: NextRequest) {
  try {
    const { deckIds, questionCounts, quizDescription } = await request.json();

    //Call the service function to generate the quiz
    const generatedQuiz = await generateQuizFromAI(
      deckIds,
      questionCounts,
      quizDescription
    );

    return NextResponse.json(generatedQuiz, { status: 200 });
  } catch (error) {
    console.error("Error generating AI quiz:", error);
    return NextResponse.json(
      {
        error: "Failed to generate AI quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
