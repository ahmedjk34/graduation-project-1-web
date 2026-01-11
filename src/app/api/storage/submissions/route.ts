import { uploadFile, serveFile, deleteFile } from "@/services/storageServices";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const courseId = formData.get("courseId")?.toString();
    const assignmentId = formData.get("assignmentId")?.toString();
    const studentId = formData.get("studentId")?.toString();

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

    if (!assignmentId) {
      return NextResponse.json(
        { error: "assignmentId is required" },
        { status: 400 }
      );
    }

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId is required" },
        { status: 400 }
      );
    }

    const typedFile = file as File;
    const uniquePath = `${courseId}/${assignmentId}/${studentId}/${Date.now()}-${
      typedFile.name
    }`;
    const storedPath = await uploadFile(typedFile, "submissions", uniquePath);
    const publicUrl = await serveFile(storedPath, "submissions");

    return NextResponse.json(
      {
        path: storedPath,
        url: publicUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error uploading submission file:", error);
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

    await deleteFile(path, "submissions");

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting submission file:", error);
    return NextResponse.json(
      {
        error: "Failed to delete file",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
