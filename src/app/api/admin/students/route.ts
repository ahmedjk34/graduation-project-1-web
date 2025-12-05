import {
  createNewStudent,
  deleteStudent,
  getAdminStudentsData,
  updateStudent,
} from "@/services/adminService";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const students = await getAdminStudentsData();

    return NextResponse.json(students);
  } catch (error) {
    console.error("Error in GET /api/admin/students:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch students data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { full_name, email, password } = await request.json();

    const newStudent = await createNewStudent(full_name, email, password);

    return NextResponse.json(newStudent, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/admin/students:", error);

    return NextResponse.json(
      {
        error: "Failed to create student",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, full_name, email, password } = await request.json();

    const updatedStudent = await updateStudent(id, full_name, email, password);

    return NextResponse.json(updatedStudent, { status: 200 });
  } catch (error) {
    console.error("Error in PATCH /api/admin/students:", error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    const deletedStudent = await deleteStudent(id);

    return NextResponse.json(deletedStudent, { status: 200 });
  } catch (error) {
    console.error("Error in DELETE /api/admin/students:", error);
  }
}
