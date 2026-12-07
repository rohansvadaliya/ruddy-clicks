import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(_request: NextRequest) {
  // No auth required — settings like business_name are public
  const supabase = createServiceClient();

  const { data: settings, error } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }

  return NextResponse.json({ data: settings }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      business_name,
      business_mobile,
      email,
      address,
      instagram,
      logo_url,
      additional_details,
      admin_name,
      admin_mobile,
    } = body as {
      business_name?: string;
      business_mobile?: string;
      email?: string;
      address?: string;
      instagram?: string;
      logo_url?: string;
      additional_details?: string;
      admin_name?: string;
      admin_mobile?: string;
    };

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (business_name !== undefined) updates.business_name = business_name;
    if (business_mobile !== undefined) updates.business_mobile = business_mobile;
    if (email !== undefined) updates.email = email;
    if (address !== undefined) updates.address = address;
    if (instagram !== undefined) updates.instagram = instagram;
    if (logo_url !== undefined) updates.logo_url = logo_url;
    if (additional_details !== undefined) updates.additional_details = additional_details;
    if (admin_name !== undefined) updates.admin_name = admin_name;
    if (admin_mobile !== undefined) updates.admin_mobile = admin_mobile;

    const supabase = createServiceClient();

    const { data: updatedSettings, error } = await supabase
      .from("settings")
      .update(updates)
      .eq("id", 1)
      .select()
      .single();

    if (error) {
      console.error("Settings PATCH error:", error);
      return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
    }

    return NextResponse.json({ data: updatedSettings }, { status: 200 });
  } catch (err) {
    console.error("Settings PATCH error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
