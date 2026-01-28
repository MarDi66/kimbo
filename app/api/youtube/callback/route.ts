import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchYoutubeChannel,
  type YoutubeOAuthTokens,
} from "@/lib/youtube";

async function exchangeCodeForTokens(
  code: string,
  redirectUri: string,
): Promise<YoutubeOAuthTokens> {
  const clientId = process.env.YOUTUBE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_OAUTH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("missing_oauth_config");
  }

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const payload = await response.text();
  if (!response.ok) {
    throw new Error(payload || response.statusText);
  }

  return JSON.parse(payload) as YoutubeOAuthTokens;
}

async function fetchGoogleUserSubject(accessToken: string) {
  const response = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  const payload = await response.text();
  if (!response.ok) {
    throw new Error(payload || response.statusText);
  }

  const data = JSON.parse(payload) as { sub?: string };
  if (!data.sub) {
    throw new Error("missing_google_subject");
  }

  return data.sub;
}

function getSubjectFromIdToken(idToken?: string) {
  if (!idToken) return null;
  const parts = idToken.split(".");
  if (parts.length < 2) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    ) as { sub?: string };
    return payload.sub || null;
  } catch {
    return null;
  }
}

async function fetchTokenInfoScopes(accessToken: string) {
  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(
      accessToken,
    )}`,
  );

  const payload = await response.text();
  if (!response.ok) {
    throw new Error(payload || response.statusText);
  }

  const data = JSON.parse(payload) as { scope?: string };
  return data.scope ? data.scope.split(" ") : [];
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const scopeParam = url.searchParams.get("scope");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("youtube_oauth_state")?.value;
  const nextRaw = cookieStore.get("youtube_oauth_next")?.value;
  const next =
    nextRaw && nextRaw.startsWith("/") ? nextRaw : "/dashboard/videos/new";

  if (oauthError) {
    return NextResponse.redirect(
      new URL(`/dashboard/settings?youtube_error=${oauthError}`, request.url),
    );
  }

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(
      new URL(`/dashboard/settings?youtube_error=invalid_state`, request.url),
    );
  }

  const redirectUri = `${url.origin}/api/youtube/callback`;

  try {
    const tokens = await exchangeCodeForTokens(code, redirectUri);
    if (!tokens.access_token) {
      throw new Error("missing_access_token");
    }

    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("youtube_accounts")
      .select("refresh_token")
      .eq("user_id", user.id)
      .maybeSingle<{ refresh_token: string | null }>();

    const refreshToken = tokens.refresh_token || existing?.refresh_token;

    if (!refreshToken) {
      throw new Error("missing_refresh_token");
    }

    const scopes =
      scopeParam?.split(" ") ||
      tokens.scope?.split(" ") ||
      (await fetchTokenInfoScopes(tokens.access_token));
    const requiredScopes = new Set([
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.force-ssl",
    ]);
    const missingScopes = [...requiredScopes].filter(
      (scope) => !scopes.includes(scope),
    );

    if (missingScopes.length > 0) {
      return NextResponse.redirect(
        new URL(`/dashboard/settings?youtube_error=missing_scopes`, request.url),
      );
    }

    const googleSubject =
      getSubjectFromIdToken(tokens.id_token) ||
      (await fetchGoogleUserSubject(tokens.access_token));
    const channel = await fetchYoutubeChannel(tokens.access_token);

    const expiresAt = tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
      : null;

    await admin
      .from("youtube_accounts")
      .upsert(
        {
          user_id: user.id,
          google_subject: googleSubject,
          channel_id: channel.id,
          channel_title: channel.title,
          refresh_token: refreshToken,
          access_token: tokens.access_token,
          access_token_expires_at: expiresAt,
          scopes,
          updated_at: new Date().toISOString(),
        } as never,
        { onConflict: "user_id" },
      );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("YouTube OAuth callback failed:", error);
    const errorParam =
      message.includes("insufficient") || message.includes("PERMISSION_DENIED")
        ? "missing_scopes"
        : "callback_failed";
    return NextResponse.redirect(
      new URL(`/dashboard/settings?youtube_error=${errorParam}`, request.url),
    );
  }

  const response = NextResponse.redirect(new URL(next, request.url));
  response.cookies.set("youtube_oauth_state", "", { maxAge: 0, path: "/" });
  response.cookies.set("youtube_oauth_next", "", { maxAge: 0, path: "/" });
  return response;
}
