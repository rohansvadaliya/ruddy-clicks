import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { searchParams } = new URL(request.url);

  const search = searchParams.get("search");
  const sort = searchParams.get("sort") === "asc" ? "asc" : "desc";
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const paymentStatus = searchParams.get("paymentStatus");

  let query = supabase
    .from("work")
    .select(
      "id, date, client_name, occasion, project_number, price, reason, payment_status, payment_date, invoice_number, client_id"
    )
    .order("date", { ascending: sort === "asc" });

  // Clients only see their own work
  if (session.role === "client") {
    query = query.eq("client_id", session.id);
  }

  if (search) {
    query = query.ilike("client_name", `%${search}%`);
  }

  if (dateFrom) {
    query = query.gte("date", dateFrom);
  }

  if (dateTo) {
    query = query.lte("date", dateTo);
  }

  if (paymentStatus) {
    query = query.eq("payment_status", paymentStatus);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Work GET error:", error);
    return NextResponse.json({ error: "Failed to fetch work" }, { status: 500 });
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
    const { date, clientId, clientName, occasion, projectNumber, price, reason } =
      body as {
        date: string;
        clientId: string;
        clientName: string;
        occasion: string;
        projectNumber: string;
        price: number;
        reason?: string;
      };

    // Validate required fields
    if (!date || !clientId || !clientName || !occasion || !projectNumber || price === undefined || price === null) {
      return NextResponse.json(
        { error: "date, clientId, clientName, occasion, projectNumber, and price are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    // Check for duplicate project number for this client
    const { data: existing } = await supabase
      .from("work")
      .select("id")
      .eq("client_id", clientId)
      .eq("project_number", projectNumber)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "Project number already exists for this client" },
        { status: 409 }
      );
    }

    const { data: newWork, error } = await supabase
      .from("work")
      .insert({
        date,
        client_id: clientId,
        client_name: clientName,
        occasion,
        project_number: projectNumber,
        price,
        reason: reason ?? null,
        payment_status: "UNPAID",
      })
      .select()
      .single();

    if (error) {
      console.error("Work POST error:", error);
      return NextResponse.json({ error: "Failed to create work entry" }, { status: 500 });
    }

    return NextResponse.json({ data: newWork }, { status: 201 });
  } catch (err) {
    console.error("Work POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
