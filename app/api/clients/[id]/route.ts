import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const supabase = createServiceClient();

  const { data: client, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  return NextResponse.json({ data: client }, { status: 200 });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, mobile, email } = body as { name?: string; mobile?: string; email?: string };

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (name !== undefined) updates.name = name.trim();
    if (mobile !== undefined) updates.mobile = mobile.trim();
    if (email !== undefined) updates.email = email.trim();

    const supabase = createServiceClient();

    const { data: updatedClient, error } = await supabase
      .from("clients")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Clients PATCH error:", error);
      return NextResponse.json({ error: "Failed to update client" }, { status: 500 });
    }

    if (!updatedClient) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return NextResponse.json({ data: updatedClient }, { status: 200 });
  } catch (err) {
    console.error("Clients PATCH error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const supabase = createServiceClient();

  // Preserve work records by nullifying client_id (client_name stays intact)
  const { error: workUpdateError } = await supabase
    .from("work")
    .update({ client_id: null })
    .eq("client_id", id);

  if (workUpdateError) {
    console.error("Clients DELETE - work update error:", workUpdateError);
    return NextResponse.json(
      { error: "Failed to disassociate work records" },
      { status: 500 }
    );
  }

  const { error: deleteError } = await supabase
    .from("clients")
    .delete()
    .eq("id", id);

  if (deleteError) {
    console.error("Clients DELETE error:", deleteError);
    return NextResponse.json({ error: "Failed to delete client" }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
