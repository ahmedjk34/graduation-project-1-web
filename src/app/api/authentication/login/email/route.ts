// OLD SUPABASE AUTH - COMMENTED OUT
// Now using cookie-based auth with service functions instead

import { NextResponse } from "next/server";

/**
 * Legacy route (disabled).
 *
 * This file must export a handler to satisfy Next.js typechecking/build.
 * The previous Supabase-auth implementation is intentionally kept commented out below.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Endpoint disabled",
      message:
        "This legacy auth endpoint is commented out. Use the new cookie-based auth flow.",
    },
    { status: 410 }
  );
}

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
