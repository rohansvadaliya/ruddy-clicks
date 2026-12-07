import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId");
  if (!clientId) return NextResponse.json({ error: "clientId is required" }, { status: 400 });

  const supabase = createServiceClient();

  // Get client name for initials
  const { data: client } = await supabase
    .from("clients")
    .select("name")
    .eq("id", clientId)
    .single();

  // Count total work entries for this client (including all statuses)
  const { count } = await supabase
    .from("work")
    .select("id", { count: "exact", head: true })
    .eq("client_id", clientId);

  // Build initials: first 3 letters of first name, uppercase
  const firstName = (client?.name ?? "CLT").trim().split(" ")[0];
  const initials = firstName.slice(0, 3).toUpperCase().padEnd(3, "X");

  const nextNum = (count ?? 0) + 1;
  const projectNumber = `RC-${initials}-${String(nextNum).padStart(3, "0")}`;

  return NextResponse.json({ projectNumber }, { status: 200 });
}
