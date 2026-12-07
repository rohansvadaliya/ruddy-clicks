import { NextRequest, NextResponse } from "next/server";
import { signToken, COOKIE, Session } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, mobile } = body as { name: string; mobile: string };

    if (!name || !mobile) {
      return NextResponse.json(
        { error: "Name and mobile number are required" },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    const supabase = createServiceClient();
    let session: Session | null = null;

    // Check admin_users table (multiple admins, name+mobile login)
    if (!session) {
      const { data: adminUser } = await supabase
        .from("admin_users")
        .select("id, name, mobile")
        .ilike("name", trimmedName)
        .eq("mobile", trimmedMobile)
        .maybeSingle();

      if (adminUser) {
        session = {
          role: "admin",
          id: adminUser.id,
          name: adminUser.name,
          mobile: adminUser.mobile,
        };
      }
    }

    // Fall back: check settings table (original single-admin)
    if (!session) {
      const { data: settings } = await supabase
        .from("settings")
        .select("admin_name, admin_mobile")
        .eq("id", 1)
        .single();

      if (
        settings &&
        settings.admin_name?.trim().toLowerCase() === trimmedName.toLowerCase() &&
        settings.admin_mobile?.trim() === trimmedMobile
      ) {
        session = {
          role: "admin",
          id: "admin",
          name: settings.admin_name,
          mobile: settings.admin_mobile,
        };
      }
    }

    // If not admin, check clients
    if (!session) {
      const { data: client } = await supabase
        .from("clients")
        .select("id, name, mobile")
        .ilike("name", trimmedName)
        .eq("mobile", trimmedMobile)
        .single();

      if (client) {
        session = {
          role: "client",
          id: client.id,
          name: client.name,
          mobile: client.mobile,
        };
      }
    }

    if (!session) {
      return NextResponse.json(
        { error: "Invalid name or mobile number" },
        { status: 401 }
      );
    }

    const token = await signToken(session);
    const response = NextResponse.json({ user: session }, { status: 200 });
    response.cookies.set(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
