import { NextResponse } from "next/server";
import { headers } from "next/headers";

export async function GET(request: Request) {
  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const requestUrl = new URL(request.url);

  const config = {
    environment: process.env.NODE_ENV,
    requestInfo: {
      host,
      protocol,
      fullUrl: `${protocol}://${host}`,
      requestUrl: requestUrl.toString(),
    },
    supabaseConfig: {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL || "NOT_SET",
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "NOT_SET",
    },
    expectedRedirectUrl: `${protocol}://${host}/api/auth/callback`,
    configuredAppUrl: process.env.NEXT_PUBLIC_APP_URL,
    match: `${protocol}://${host}` === process.env.NEXT_PUBLIC_APP_URL,
    instructions: {
      step1: "Check if 'match' is true above",
      step2: "If false, update NEXT_PUBLIC_APP_URL in .env.local to match the 'fullUrl' value",
      step3: "Add the 'expectedRedirectUrl' to your Supabase Dashboard → Authentication → URL Configuration → Redirect URLs",
      step4: "Restart your dev server after updating .env.local",
    },
  };

  return NextResponse.json(config, {
    headers: {
      "Content-Type": "application/json",
    },
  });
}
