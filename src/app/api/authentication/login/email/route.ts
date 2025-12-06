// OLD SUPABASE AUTH - COMMENTED OUT
// Now using cookie-based auth with service functions instead

// import { createAnonClient } from "@/lib/supabase/server";
// import { NextRequest, NextResponse } from "next/server";

// // Flow:
// // 1. We parse the request body and sign in the user
// // 2. We return the user data

// export async function POST(request: NextRequest) {
//   const { email, password } = await request.json();
//   const supabase = await createAnonClient();
//   const { data, error } = await supabase.auth.signInWithPassword({
//     email,
//     password,
//   });

//   if (error) {
//     return NextResponse.json({ error: error.message }, { status: 401 });
//   }

//   return NextResponse.json(data);
// }
