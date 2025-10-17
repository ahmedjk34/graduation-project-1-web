"use server"
import { NextResponse } from "next/server";// i will use this for make response to client

const DemoVariable = {
  email: "ahmad@gmail.com",
  password: "123456",
};


export async function POST(request: Request) {
  try {

     const body = await request.json();
     const { email, password } = body;

     if (!email || !password) {
     return NextResponse.json(      
      { message: "Email and password are required" },
        { status: 400 }
      );
     }
       
     if(email === DemoVariable.email && password === DemoVariable.password) {
      return NextResponse.json(
        { message: "Login successful", user: { email } },
        { status: 200 }
      );
     } else {
       return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }
  } catch (error: any) {
    console.error("Error in login route:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
