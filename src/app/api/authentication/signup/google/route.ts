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

// export async function POST(request: NextRequest) {
//   const supabase = await createAnonClient();
//   const origin = request.headers.get("origin") || request.nextUrl.origin;
//   const callbackUrl = `${origin}/api/authentication/signup/google/callback`;

//   const { data, error } = await supabase.auth.signInWithOAuth({
//     provider: "google",
//     options: {
//       redirectTo: callbackUrl,
//     },
//   });

//   if (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }

//   return NextResponse.json({ url: data.url });
// }
