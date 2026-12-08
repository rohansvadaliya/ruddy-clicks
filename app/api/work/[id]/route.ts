import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";
import { sendPushToUser } from "@/lib/push";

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
      "id, date, client_name, occasion, project_number, price, reason, payment_status, work_status, payment_date, invoice_number, client_id"
    )
    .eq("id", id)
    .single();

  if (error || !work) {
    return NextResponse.json({ error: "Work entry not found" }, { status: 404 });
  }

  if (session.role === "client" && work.client_id !== session.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(work, { status: 200 });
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

    // Accept both snake_case and camelCase
    const date = body.date;
    const client_id = body.client_id ?? body.clientId;
    const occasion = body.occasion;
    const project_number = body.project_number ?? body.projectNumber;
    const price = body.price;
    const reason = body.reason;
    const payment_status = body.payment_status;
    const work_status = body.work_status;

    const supabase = createServiceClient();

    const { data: existing, error: fetchError } = await supabase
      .from("work")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Work entry not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (date !== undefined) updates.date = date;
    if (occasion !== undefined) updates.occasion = occasion;
    if (price !== undefined) updates.price = price;
    if (reason !== undefined) updates.reason = reason;

    if (client_id !== undefined) {
      updates.client_id = client_id;
      // Re-fetch client name when client changes
      const { data: client } = await supabase
        .from("clients")
        .select("name")
        .eq("id", client_id)
        .single();
      if (client) updates.client_name = client.name;
    }

    // Handle project_number change with uniqueness check
    if (project_number !== undefined && project_number !== existing.project_number) {
      const targetClientId = client_id ?? existing.client_id;
      const { data: duplicate } = await supabase
        .from("work")
        .select("id")
        .eq("client_id", targetClientId)
        .eq("project_number", project_number)
        .neq("id", id)
        .maybeSingle();

      if (duplicate) {
        return NextResponse.json(
          { error: "Project number already exists for this client" },
          { status: 409 }
        );
      }
      updates.project_number = project_number;
    }

    if (work_status !== undefined) updates.work_status = work_status;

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

    // Notify client if work_status changed
    if (work_status !== undefined && work_status !== existing.work_status) {
      const statusLabel = work_status === "completed" ? "Completed ✅" : work_status === "cancelled" ? "Cancelled ❌" : "Pending ⏳";
      sendPushToUser(existing.client_id, {
        title: "Work Status Updated",
        body: `${existing.occasion || existing.project_number} is now ${statusLabel}`,
        url: "/client/work",
      }).catch(() => {});
    }

    return NextResponse.json(updatedWork, { status: 200 });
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
