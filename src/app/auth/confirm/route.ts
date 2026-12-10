import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  // Fixed destinations prevent open redirects. Only email confirmation is in scope.
  if (
    token_hash &&
    (type === "email" || type === "signup") &&
    supabaseConfig()
  ) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error)
      return NextResponse.redirect(new URL("/onboarding", request.url), {
        headers: { "Cache-Control": "private, no-store" },
      });
  }
  return NextResponse.redirect(
    new URL("/login?error=confirmation", request.url),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
