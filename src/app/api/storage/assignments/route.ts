import { uploadFile, serveFile, deleteFile } from "@/services/storageServices";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const courseId = formData.get("courseId")?.toString();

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
    const uniquePath = `${courseId}/${Date.now()}-${typedFile.name}`;
    const storedPath = await uploadFile(typedFile, "assignments", uniquePath);
    const publicUrl = await serveFile(storedPath, "assignments");

    return NextResponse.json(
      {
        path: storedPath,
        url: publicUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error uploading assignment file:", error);
    return NextResponse.json(
      {
        error: "Failed to upload file",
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
        { error: "File path is required" },
        { status: 400 }
      );
    }

    await deleteFile(path, "assignments");

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting assignment file:", error);
    return NextResponse.json(
      {
        error: "Failed to delete file",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
