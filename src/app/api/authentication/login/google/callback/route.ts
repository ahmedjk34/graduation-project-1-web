// OLD SUPABASE AUTH - COMMENTED OUT
// Now using cookie-based auth with service functions instead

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

//   if (authError || !authData.user) {
//     return NextResponse.redirect(
//       new URL("/authentication?error=auth_failed", request.url)
//     );
//   }

//   // For login, we just authenticate - no profile creation needed
//   return NextResponse.redirect(
//     new URL("/authentication?success=true", request.url)
//   );
// }


