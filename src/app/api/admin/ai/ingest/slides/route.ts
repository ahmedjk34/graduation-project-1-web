import { getCurrentUser } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import { ingestSlideDeck } from "@/services/aiService";
import { NextResponse } from "next/server";

function resolveSlideFileType(file: File): "pdf" | "pptx" | null {
  const mimeType = file.type;

  if (mimeType === "application/pdf") {
    return "pdf";
  }

  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    mimeType === "application/vnd.ms-powerpoint"
  ) {
    return "pptx";
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const courseId = formData.get("courseId")?.toString() || null;

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "A slide deck file must be provided" },
        { status: 400 }
      );
    }

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required for slide deck ingestion" },
        { status: 400 }
      );
    }

    const typedFile = file as File;
    const fileType = resolveSlideFileType(typedFile);

    if (!fileType) {
      return NextResponse.json(
        { error: "Unsupported slide deck type. Use PDF or PPTX." },
        { status: 400 }
      );
    }

    const { deck_id, slides_processed, metadata } = await ingestSlideDeck(
      typedFile,
      fileType
    );

    const supabase = await createAnonClient();
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from("slide_decks")
      .insert([
        {
          deck_id,
          filename: typedFile.name,
          file_type: fileType,
          attachment_url: null,
          total_slides: slides_processed,
          uploaded_by: user?.id ?? null,
          course_id: courseId,
          metadata,
        },
      ])
      .select("id")
      .single();

    if (error) {
      throw new Error("Error inserting slide deck metadata: " + error.message);
    }

    return NextResponse.json(
      {
        deckId: deck_id,
        slidesProcessed: slides_processed,
        fileName: typedFile.name,
        ingestedAt: new Date().toISOString(),
        recordId: data?.id ?? null,
        metadata,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error ingesting slide deck:", error);
    return NextResponse.json(
      {
        error: "Failed to ingest slide deck",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
