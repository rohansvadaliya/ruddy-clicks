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

  const { id } = await params;
  const supabase = createServiceClient();

  const { data: work, error } = await supabase
    .from("work")
    .select(
      "id, date, client_name, occasion, project_number, price, reason, payment_status, payment_date, invoice_number, client_id"
    )
    .eq("id", id)
    .single();

  if (error || !work) {
    return NextResponse.json({ error: "Work entry not found" }, { status: 404 });
  }

  // Clients can only view their own work
  if (session.role === "client" && work.client_id !== session.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ data: work }, { status: 200 });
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
    const {
      date,
      clientId,
      clientName,
      occasion,
      projectNumber,
      price,
      reason,
      payment_status,
    } = body as {
      date?: string;
      clientId?: string;
      clientName?: string;
      occasion?: string;
      projectNumber?: string;
      price?: number;
      reason?: string;
      payment_status?: "PAID" | "UNPAID";
    };

    const supabase = createServiceClient();

    // Fetch existing work to get current values
    const { data: existing, error: fetchError } = await supabase
      .from("work")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Work entry not found" }, { status: 404 });
    }

    // Build update object
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (date !== undefined) updates.date = date;
    if (clientId !== undefined) updates.client_id = clientId;
    if (clientName !== undefined) updates.client_name = clientName;
    if (occasion !== undefined) updates.occasion = occasion;
    if (price !== undefined) updates.price = price;
    if (reason !== undefined) updates.reason = reason;

    // Handle projectNumber change with uniqueness check
    if (projectNumber !== undefined && projectNumber !== existing.project_number) {
      const targetClientId = clientId ?? existing.client_id;
      const { data: duplicate } = await supabase
        .from("work")
        .select("id")
        .eq("client_id", targetClientId)
        .eq("project_number", projectNumber)
        .neq("id", id)
        .single();

      if (duplicate) {
        return NextResponse.json(
          { error: "Project number already exists for this client" },
          { status: 409 }
        );
      }
      updates.project_number = projectNumber;
    }

    // Handle payment_status changes
    if (payment_status !== undefined) {
      updates.payment_status = payment_status;
      if (payment_status === "PAID") {
        updates.payment_date = new Date().toISOString().split("T")[0];
      } else if (payment_status === "UNPAID") {
        updates.payment_date = null;
      }
    }

    const { data: updatedWork, error: updateError } = await supabase
      .from("work")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      console.error("Work PATCH error:", updateError);
      return NextResponse.json({ error: "Failed to update work entry" }, { status: 500 });
    }

    return NextResponse.json({ data: updatedWork }, { status: 200 });
  } catch (err) {
    console.error("Work PATCH error:", err);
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

  const { error } = await supabase.from("work").delete().eq("id", id);

  if (error) {
    console.error("Work DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete work entry" }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
