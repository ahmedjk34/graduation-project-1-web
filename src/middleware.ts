"use server";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "./lib/session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const user = await getCurrentUser();

  if (pathname.startsWith("/admin") && user?.role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith("/instructor") && user?.role !== "instructor") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith("/student") && user?.role !== "student") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/instructor/:path*", "/student/:path*"],
};
