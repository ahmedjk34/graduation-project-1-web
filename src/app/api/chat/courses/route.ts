import { getInstructorCoursesData } from "@/services/instructorService";
import { Course } from "@/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const userRole = searchParams.get("userRole");

    if (!userId || !userRole) {
      return NextResponse.json(
        { error: "Missing userId or userRole parameter" },
        { status: 400 }
      );
    }

    //Fetch the courses related based on user type
    let courses: Course[] = [];
    if (userRole === "student") {
      //TODO: implement student courses fetch
      //   courses = await getStudentCoursesData(userId);
      courses = [];
    } else if (userRole === "instructor") {
      courses = await getInstructorCoursesData(userId);
    } else {
      return NextResponse.json(
        { error: "Invalid userRole parameter" },
        { status: 400 }
      );
    }

    return NextResponse.json(courses);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch decks" },
      { status: 500 }
    );
  }
}
