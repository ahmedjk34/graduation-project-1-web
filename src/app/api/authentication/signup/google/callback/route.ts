// OLD SUPABASE AUTH - COMMENTED OUT
// Now using cookie-based auth with service functions instead

import { NextRequest, NextResponse } from "next/server";

/**
 * Legacy route (disabled).
 *
 * This file must export a handler to satisfy Next.js typechecking/build.
 * The previous Supabase-auth implementation is intentionally kept commented out below.
 */
export async function GET(_request: NextRequest) {
  return NextResponse.json(
    {
      error: "Endpoint disabled",
      message:
        "This legacy OAuth callback endpoint is commented out. Use the new cookie-based auth flow.",
    },
    { status: 410 }
  );
}

// import { createAnonClient } from "@/lib/supabase/server";
// import { NextRequest, NextResponse } from "next/server";

// export async function GET(request: NextRequest) {
//   const { searchParams } = new URL(request.url);
//   const code = searchParams.get("code");

//   if (!code) {
//     return NextResponse.redirect(
//       new URL("/authentication?error=missing_code", request.url)
//     );
//   }

//   const supabase = await createAnonClient();
//   const { data: authData, error: authError } =
//     await supabase.auth.exchangeCodeForSession(code);

//   if (authError || !authData.user || !authData.user.email) {
//     return NextResponse.redirect(
//       new URL("/authentication?error=auth_failed", request.url)
//     );
//   }

//   // Supabase automatically links accounts by email during OAuth
//   // So authData.user is the correct user (existing or new) for this email
//   // Check if profile exists for this user
//   const { data: existingProfile } = await supabase
//     .from("profiles")
//     .select("*")
//     .eq("id", authData.user.id)
//     .single();

//   if (existingProfile) {
//     return NextResponse.redirect(
//       new URL("/authentication?success=true", request.url)
//     );
//   }

//   // Create new profile
//   const fullName =
//     authData.user.user_metadata?.full_name ||
//     authData.user.user_metadata?.name ||
//     authData.user.email.split("@")[0] ||
//     "User";

//   await supabase.from("profiles").insert({
//     id: authData.user.id,
//     full_name: fullName,
//     role: "student",
//   });

//   return NextResponse.redirect(
//     new URL("/authentication?success=true", request.url)
//   );
// }
