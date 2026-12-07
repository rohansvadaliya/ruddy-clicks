import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createServiceClient } from "@/lib/supabase";
import { signToken, COOKIE } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(`${origin}/login?error=${errorParam}`);
  }
  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=no_code`);
  }

  // SSR client to handle PKCE code exchange via cookies
  const tempResponse = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(list) {
          list.forEach(({ name, value, options }) =>
            tempResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user?.email) {
    return NextResponse.redirect(`${origin}/login?error=google_failed`);
  }

  const email = data.user.email.toLowerCase();
  const db = createServiceClient();

  // Check admin_users table (supports multiple admins)
  const { data: adminUser } = await db
    .from("admin_users")
    .select("id, name, mobile")
    .eq("email", email)
    .maybeSingle();

  if (adminUser) {
    const token = await signToken({
      role: "admin",
      id: adminUser.id,
      name: adminUser.name || data.user.user_metadata?.full_name || email,
      mobile: adminUser.mobile || "",
    });
    const res = NextResponse.redirect(`${origin}/admin/dashboard`);
    res.cookies.set(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });
    return res;
  }

  // Fall back: check settings.email (original single-admin support)
  const { data: settings } = await db
    .from("settings")
    .select("email, admin_name, admin_mobile")
    .eq("id", 1)
    .single();

  if (settings?.email && settings.email.toLowerCase() === email) {
    const token = await signToken({
      role: "admin",
      id: "admin",
      name: settings.admin_name,
      mobile: settings.admin_mobile,
    });
    const res = NextResponse.redirect(`${origin}/admin/dashboard`);
    res.cookies.set(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });
    return res;
  }

  // Check if client (email must match clients.email)
  const { data: client } = await db
    .from("clients")
    .select("id, name, mobile")
    .eq("email", email)
    .single();

  if (client) {
    const token = await signToken({
      role: "client",
      id: client.id,
      name: client.name,
      mobile: client.mobile,
    });
    const res = NextResponse.redirect(`${origin}/client/dashboard`);
    res.cookies.set(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });
    return res;
  }

  // No matching account found
  return NextResponse.redirect(`${origin}/login?error=not_registered`);
}
