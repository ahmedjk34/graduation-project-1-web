import { getCurrentUser } from "@/lib/session";
import { createAnonClient } from "@/lib/supabase/server";
import { ingestPdfDocument } from "@/services/aiService";
import { NextResponse } from "next/server";

function isPdfFile(file: File) {
  const mimeType = file.type;
  return mimeType === "application/pdf";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "A PDF document must be provided" },
        { status: 400 }
      );
    }

    const typedFile = file as File;

    if (!isPdfFile(typedFile)) {
      return NextResponse.json(
        { error: "Unsupported document type. Use PDF." },
        { status: 400 }
      );
    }

    const ingestionResponse = await ingestPdfDocument(typedFile);
    const summary = ingestionResponse?.summary ?? null;

    let totalPages: number | null = null;
    let totalChunks: number | null = null;
    const indexedFiles = summary?.files_indexed ?? [];

    if (Array.isArray(indexedFiles) && indexedFiles.length > 0) {
      const match =
        indexedFiles.find((entry: any) => entry.file === typedFile.name) ??
        indexedFiles[0];
      totalPages = match?.pages ?? null;
      totalChunks = match?.chunks ?? null;
    }

    const supabase = await createAnonClient();
    const user = await getCurrentUser();

    const { data, error } = await supabase
      .from("rag_documents")
      .insert([
        {
          filename: typedFile.name,
          file_type: "pdf",
          attachment_url: null,
          total_pages: totalPages,
          total_chunks: totalChunks,
          uploaded_by: user?.id ?? null,
          metadata: ingestionResponse ?? null,
        },
      ])
      .select("id")
      .single();

    if (error) {
      throw new Error("Error inserting document metadata: " + error.message);
    }

    return NextResponse.json(
      {
        status: ingestionResponse?.status ?? "ok",
        fileName: typedFile.name,
        ingestedAt: new Date().toISOString(),
        totalPages,
        totalChunks,
        summary,
        recordId: data?.id ?? null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error ingesting PDF document:", error);
    return NextResponse.json(
      {
        error: "Failed to ingest PDF document",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
