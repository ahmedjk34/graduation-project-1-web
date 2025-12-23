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

// //Flow:
// //1. We parse the request body and create a new user in the auth table
// //2. We create a new profile in the profiles table
// //3. We return the user data

// export async function POST(request: NextRequest) {
//   const { fullName, email, password, role } = await request.json();
//   const supabase = await createAnonClient();
//   const { data, error } = await supabase.auth.signUp({
//     email,
//     password,
//   });
//   if (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
//   const { data: profileData, error: profileError } = await supabase
//     .from("profiles")
//     .insert({
//       id: data.user?.id,
//       full_name: fullName,
//       role: role,
//     });
//   if (profileError) {
//     return NextResponse.json({ error: profileError.message }, { status: 500 });
//   }

//   return NextResponse.json(data);
// }
