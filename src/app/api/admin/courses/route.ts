import {
  getAdminCoursesData,
  createNewCourse,
  updateCourse,
  deleteCourse,
} from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const courses = await getAdminCoursesData();

    return NextResponse.json(courses);
  } catch (error) {
    console.error("Error in GET /api/admin/courses:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch courses data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { code, name, description, semester, instructor_id, status } =
      await request.json();

    const newCourse = await createNewCourse(
      code,
      name,
      description || null,
      semester || null,
      instructor_id,
      status || "active"
    );

    return NextResponse.json(newCourse, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/admin/courses:", error);

    return NextResponse.json(
      {
        error: "Failed to create course",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, code, name, description, semester, instructor_id, status } =
      await request.json();

    const updatedCourse = await updateCourse(
      id,
      code,
      name,
      description || null,
      semester || null,
      instructor_id,
      status
    );

    return NextResponse.json(updatedCourse, { status: 200 });
  } catch (error) {
    console.error("Error in PATCH /api/admin/courses:", error);

    return NextResponse.json(
      {
        error: "Failed to update course",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    const deletedCourse = await deleteCourse(id);

    return NextResponse.json(deletedCourse, { status: 200 });
  } catch (error) {
    console.error("Error in DELETE /api/admin/courses:", error);

    return NextResponse.json(
      {
        error: "Failed to delete course",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
