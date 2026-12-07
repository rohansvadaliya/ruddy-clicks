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
    // Support single or multiple project numbers
    const projectNumbers: string[] = Array.isArray(body.projectNumbers)
      ? body.projectNumbers
      : (body.projectNumber ?? body.project_number)
        ? [body.projectNumber ?? body.project_number]
        : [];

    if (!clientId || projectNumbers.length === 0) {
      return NextResponse.json(
        { error: "clientId and at least one projectNumber are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    // Fetch all selected work entries
    const { data: workRows, error: fetchError } = await supabase
      .from("work")
      .select("*")
      .eq("client_id", clientId)
      .in("project_number", projectNumbers)
      .order("date", { ascending: true });

    if (fetchError || !workRows || workRows.length === 0) {
      return NextResponse.json({ error: "No matching projects found" }, { status: 404 });
    }

    // Fetch client info
    const { data: client } = await supabase
      .from("clients")
      .select("name, mobile")
      .eq("id", clientId)
      .single();

    // Count client's existing invoices to generate next number
    const { count: clientInvoiceCount } = await supabase
      .from("work")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientId)
      .not("invoice_number", "is", null);

    const nextNumber = (clientInvoiceCount ?? 0) + 1;
    const now = new Date();
    const yyyy = now.getFullYear().toString().slice(-2);
    const invoiceNumber = `RDY-${yyyy}-${String(nextNumber).padStart(3, "0")}`;

    // Stamp invoice number on all selected work rows that don't already have one
    const idsToUpdate = workRows.filter(w => !w.invoice_number).map(w => w.id);
    if (idsToUpdate.length > 0) {
      const { error: updateError } = await supabase
        .from("work")
        .update({ invoice_number: invoiceNumber })
        .in("id", idsToUpdate);

      if (updateError) {
        console.error("Invoices POST update error:", updateError);
        return NextResponse.json({ error: "Failed to generate invoice" }, { status: 500 });
      }
    }

    const totalAmount = workRows.reduce((s, w) => s + (Number(w.price) || 0), 0);
    const paidAmount = workRows.filter(w => w.payment_status === "PAID").reduce((s, w) => s + (Number(w.price) || 0), 0);
    const overallStatus = paidAmount >= totalAmount ? "PAID" : "UNPAID";

    return NextResponse.json({
      invoice_number: invoiceNumber,
      client_name: client?.name ?? workRows[0].client_name ?? "",
      client_mobile: client?.mobile ?? "",
      project_number: workRows.map(w => w.project_number).join(", "),
      date: workRows[0].date,
      occasion: workRows[0].occasion,
      items: workRows.map(w => ({
        occasion: w.occasion,
        project_number: w.project_number,
        date: w.date,
        price: Number(w.price) || 0,
      })),
      total_amount: totalAmount,
      paid_amount: paidAmount,
      unpaid_amount: totalAmount - paidAmount,
      payment_status: overallStatus,
    }, { status: 200 });
  } catch (err) {
    console.error("Invoices POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
