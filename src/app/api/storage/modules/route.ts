import { ingestSlidesModule, uploadLectureVideoToDrive } from "@/services/instructorService";
import { NextResponse } from "next/server";
import { deleteFileFromDrive } from "@/lib/google";
import { deleteFile, serveFile, uploadFile } from "@/services/storageServices";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const courseId = formData.get("courseId")?.toString();
    const moduleType = formData.get("moduleType")?.toString();
    const instructorId = formData.get("instructorId")?.toString();

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "A file must be provided" },
        { status: 400 }
      );
    }

    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    const typedFile = file as File;

    const mimeType = typedFile.type;

    if (mimeType.startsWith("video/")) {
      // Upload to Google Drive
      const { fileId, publicUrl, webViewLink } =
        await uploadLectureVideoToDrive(typedFile, courseId);

      // Return webViewLink as url for compatibility [tried to return public url which i thought was right, turns out it gives download link]
      return NextResponse.json(
        {
          path: fileId, // Store fileId as path for potential deletion
          url: webViewLink, // Now url is the Google Drive view link
          publicUrl, // Still return publicUrl for reference if needed
          fileId, // Google Drive file ID
        },
        { status: 201 }
      );
    } else if (
      mimeType === "application/pdf" ||
      mimeType ===
        "application/vnd.openxmlformats-officedocument.presentationml.presentation" || // .pptx
      mimeType === "application/vnd.ms-powerpoint" // .ppt
    ) {
      // Upload to Supabase Storage (used for Slides attachments)
      const uniquePath = `${courseId}/${Date.now()}-${typedFile.name}`;
      const storedPath = await uploadFile(typedFile, "modules", uniquePath);
      const publicUrl = await serveFile(storedPath, "modules");

      // IMPORTANT: Only ingest into slide_decks / RAG pipeline when it's a Slides module.
      // Other module types might also upload PDFs in the future, but we don't ingest them.
      if (moduleType === "Slides") {
        if (!instructorId) {
          return NextResponse.json(
            { error: "instructorId is required for Slides ingestion" },
            { status: 400 }
          );
        }

        const fileType: "pdf" | "pptx" =
          mimeType === "application/pdf" ? "pdf" : "pptx";

        await ingestSlidesModule(instructorId, typedFile, fileType, publicUrl, courseId);
      }

      return NextResponse.json(
        {
          path: storedPath,
          url: publicUrl,
        },
        { status: 201 }
      );
    } else {
      return NextResponse.json(
        { error: "Unsupported file type." },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error uploading lecture video to Google Drive:", error);
    return NextResponse.json(
      {
        error: "Failed to upload file to Google Drive",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { path } = await request.json();

    if (!path) {
      return NextResponse.json(
        { error: "File path (fileId) is required" },
        { status: 400 }
      );
    }

    // Supabase Storage module uploads use a "{courseId}/{timestamp}-{filename}" path.
    // Lecture videos use a Google Drive fileId (no slashes).
    if (typeof path === "string" && path.includes("/")) {
      await deleteFile(path, "modules");
    } else {
      await deleteFileFromDrive(path);
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting lecture video from Google Drive:", error);
    return NextResponse.json(
      {
        error: "Failed to delete file from Google Drive",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
