import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";
import { sendPushToUser } from "@/lib/push";

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { searchParams } = new URL(request.url);

  const sort = searchParams.get("sort") === "asc" ? "asc" : "desc";
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const paymentStatus = searchParams.get("paymentStatus");
  const clientId = searchParams.get("clientId");
  const search = searchParams.get("search");

  let query = supabase
    .from("work")
    .select(
      "id, date, client_name, occasion, project_number, price, reason, payment_status, work_status, payment_date, invoice_number, client_id"
    )
    .order("date", { ascending: sort === "asc" });

  // Clients only see their own work
  if (session.role === "client") {
    query = query.eq("client_id", session.id);
  } else if (clientId) {
    query = query.eq("client_id", clientId);
  }

  if (search) {
    query = query.ilike("client_name", `%${search}%`);
  }
  if (dateFrom) query = query.gte("date", dateFrom);
  if (dateTo) query = query.lte("date", dateTo);
  if (paymentStatus) query = query.eq("payment_status", paymentStatus);

  const { data, error } = await query;

  if (error) {
    console.error("Work GET error:", error);
    return NextResponse.json({ error: "Failed to fetch work" }, { status: 500 });
  }

  return NextResponse.json(data ?? [], { status: 200 });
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

    // Accept both snake_case and camelCase from frontend
    const date = body.date;
    const client_id = body.client_id ?? body.clientId;
    const occasion = body.occasion;
    const project_number = body.project_number ?? body.projectNumber;
    const price = body.price;
    const reason = body.reason ?? null;
    const payment_status = body.payment_status ?? "UNPAID";

    if (!date || !client_id || !project_number || price === undefined || price === null) {
      return NextResponse.json(
        { error: "date, client_id, project_number, and price are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    // Look up client name
    const { data: client } = await supabase
      .from("clients")
      .select("name")
      .eq("id", client_id)
      .single();

    const work_status = body.work_status ?? "completed";
    const client_name = client?.name ?? "";

    // Check for duplicate project number for this client
    const { data: existing } = await supabase
      .from("work")
      .select("id")
      .eq("client_id", client_id)
      .eq("project_number", project_number)
      .maybeSingle();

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
        client_id,
        client_name,
        occasion,
        project_number,
        price,
        reason,
        payment_status,
        work_status,
      })
      .select()
      .single();

    if (error) {
      console.error("Work POST error:", error);
      return NextResponse.json({ error: "Failed to create work entry" }, { status: 500 });
    }

    // Notify client about new work
    sendPushToUser(client_id, {
      title: "New Project Added",
      body: `${occasion || "A new project"} (${project_number}) has been added for you.`,
      url: "/client/work",
    }).catch(() => {});

    return NextResponse.json(newWork, { status: 201 });
  } catch (err) {
    console.error("Work POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
