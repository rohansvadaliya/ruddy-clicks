import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");
  const month = searchParams.get("month");

  if (!clientId) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }

  if (!month) {
    return NextResponse.json({ error: "month is required (format: YYYY-MM)" }, { status: 400 });
  }

  const monthMatch = month.match(/^(\d{4})-(\d{2})$/);
  if (!monthMatch) {
    return NextResponse.json({ error: "month must be in YYYY-MM format" }, { status: 400 });
  }

  const year = parseInt(monthMatch[1], 10);
  const monthNum = parseInt(monthMatch[2], 10);

  if (monthNum < 1 || monthNum > 12) {
    return NextResponse.json({ error: "Invalid month value" }, { status: 400 });
  }

  const monthStart = `${year}-${String(monthNum).padStart(2, "0")}-01`;
  const lastDay = new Date(year, monthNum, 0).getDate();
  const monthEnd = `${year}-${String(monthNum).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const supabase = createServiceClient();

  const { data: items, error } = await supabase
    .from("work")
    .select(
      "id, date, client_name, occasion, project_number, price, reason, payment_status, payment_date, invoice_number, client_id"
    )
    .eq("client_id", clientId)
    .gte("date", monthStart)
    .lte("date", monthEnd)
    .order("date", { ascending: true });

  if (error) {
    console.error("Payments GET error:", error);
    return NextResponse.json({ error: "Failed to fetch payment data" }, { status: 500 });
  }

  return NextResponse.json(items ?? [], { status: 200 });
}
