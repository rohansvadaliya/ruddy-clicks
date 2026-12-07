import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(_request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  let query = supabase
    .from("work")
    .select(
      "id, date, client_name, occasion, project_number, price, reason, payment_status, payment_date, invoice_number, client_id"
    )
    .not("invoice_number", "is", null)
    .order("date", { ascending: false });

  if (session.role === "client") {
    query = query.eq("client_id", session.id);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Invoices GET error:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { clientId, projectNumber } = body as {
      clientId: string;
      projectNumber: string;
    };

    if (!clientId || !projectNumber) {
      return NextResponse.json(
        { error: "clientId and projectNumber are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    // Find the work entry
    const { data: work, error: fetchError } = await supabase
      .from("work")
      .select("*")
      .eq("client_id", clientId)
      .eq("project_number", projectNumber)
      .single();

    if (fetchError || !work) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // If invoice already exists, return existing data
    if (work.invoice_number) {
      const { data: settings } = await supabase
        .from("settings")
        .select("*")
        .eq("id", 1)
        .single();

      return NextResponse.json(
        { data: { work, invoice_number: work.invoice_number, business: settings } },
        { status: 200 }
      );
    }

    // Generate new invoice number
    // Count all work entries that already have an invoice_number
    const { count: existingCount } = await supabase
      .from("work")
      .select("id", { count: "exact", head: true })
      .not("invoice_number", "is", null);

    const nextNumber = (existingCount ?? 0) + 1;
    const now = new Date();
    const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const invoiceNumber = `RDY-${yyyymm}-${String(nextNumber).padStart(4, "0")}`;

    // Update work record with the new invoice number
    const { data: updatedWork, error: updateError } = await supabase
      .from("work")
      .update({ invoice_number: invoiceNumber, updated_at: new Date().toISOString() })
      .eq("id", work.id)
      .select()
      .single();

    if (updateError) {
      console.error("Invoices POST update error:", updateError);
      return NextResponse.json({ error: "Failed to generate invoice" }, { status: 500 });
    }

    // Fetch business settings for the response
    const { data: settings } = await supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .single();

    return NextResponse.json(
      {
        data: {
          work: updatedWork,
          invoice_number: invoiceNumber,
          business: settings,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Invoices POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
