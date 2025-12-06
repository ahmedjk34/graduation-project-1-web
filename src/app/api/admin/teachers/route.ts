import {
  createUser,
  deleteUser,
  getAdminTeachersData,
  updateUser,
} from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const teachers = await getAdminTeachersData();

    return NextResponse.json(teachers);
  } catch (error) {
    console.error("Error in GET /api/admin/teachers:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch teachers data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { full_name, email, password } = await request.json();

    const newTeacher = await createUser(
      "instructor",
      full_name,
      email,
      password
    );

    return NextResponse.json(newTeacher, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/admin/teachers:", error);

    return NextResponse.json(
      {
        error: "Failed to create teacher",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, full_name, email, password } = await request.json();

    const updatedTeacher = await updateUser(id, full_name, email, password);

    return NextResponse.json(updatedTeacher, { status: 200 });
  } catch (error) {
    console.error("Error in PATCH /api/admin/teachers:", error);

    return NextResponse.json(
      {
        error: "Failed to update teacher",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    const deletedTeacher = await deleteUser(id);

    return NextResponse.json(deletedTeacher, { status: 200 });
  } catch (error) {
    console.error("Error in DELETE /api/admin/teachers:", error);

    return NextResponse.json(
      {
        error: "Failed to delete teacher",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
