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
      "id, date, client_name, occasion, project_number, price, payment_status, invoice_number, client_id"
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

  // Map price → total_amount/paid_amount/unpaid_amount for the list view
  const invoices = (data ?? []).map((row) => {
    const price = Number(row.price) || 0;
    const paid = row.payment_status === "PAID" ? price : 0;
    return {
      ...row,
      total_amount: price,
      paid_amount: paid,
      unpaid_amount: price - paid,
      created_at: row.date,
    };
  });

  return NextResponse.json(invoices, { status: 200 });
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
    const clientId = body.clientId ?? body.client_id;
    const projectNumber = body.projectNumber ?? body.project_number;

    if (!clientId || !projectNumber) {
      return NextResponse.json(
        { error: "clientId and projectNumber are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    const { data: work, error: fetchError } = await supabase
      .from("work")
      .select("*")
      .eq("client_id", clientId)
      .eq("project_number", projectNumber)
      .single();

    if (fetchError || !work) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Fetch client info
    const { data: client } = await supabase
      .from("clients")
      .select("name, mobile")
      .eq("id", clientId)
      .single();

    // Fetch settings
    const { data: settings } = await supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .single();

    let invoiceNumber = work.invoice_number;

    // Generate new invoice number if one doesn't exist
    if (!invoiceNumber) {
      // Count invoices already generated for THIS client
      const { count: clientInvoiceCount } = await supabase
        .from("work")
        .select("id", { count: "exact", head: true })
        .eq("client_id", clientId)
        .not("invoice_number", "is", null);

      const nextNumber = (clientInvoiceCount ?? 0) + 1;
      const now = new Date();
      const yyyy = now.getFullYear().toString().slice(-2);
      invoiceNumber = `RDY-${yyyy}-${String(nextNumber).padStart(3, "0")}`;

      const { error: updateError } = await supabase
        .from("work")
        .update({ invoice_number: invoiceNumber, updated_at: new Date().toISOString() })
        .eq("id", work.id);

      if (updateError) {
        console.error("Invoices POST update error:", updateError);
        return NextResponse.json({ error: "Failed to generate invoice" }, { status: 500 });
      }
    }

    const price = Number(work.price) || 0;
    const paid = work.payment_status === "PAID" ? price : 0;

    // Return flat structure the frontend expects
    return NextResponse.json({
      invoice_number: invoiceNumber,
      client_name: client?.name ?? work.client_name ?? "",
      client_mobile: client?.mobile ?? "",
      project_number: work.project_number,
      date: work.date,
      occasion: work.occasion,
      items: [{
        occasion: work.occasion,
        project_number: work.project_number,
        date: work.date,
        price,
      }],
      total_amount: price,
      paid_amount: paid,
      unpaid_amount: price - paid,
      payment_status: work.payment_status,
    }, { status: 200 });
  } catch (err) {
    console.error("Invoices POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
