import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workId } = await params;
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("work_notes")
    .select("id, note, created_at")
    .eq("work_id", workId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Notes GET error:", error);
    return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 });
  }

  return NextResponse.json(data ?? [], { status: 200 });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { id: workId } = await params;
    const body = await request.json();
    const note = (body.note ?? "").trim();

    if (!note) {
      return NextResponse.json({ error: "Note cannot be empty" }, { status: 400 });
    }

    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("work_notes")
      .insert({ work_id: workId, note })
      .select("id, note, created_at")
      .single();

    if (error) {
      console.error("Notes POST error:", error);
      return NextResponse.json({ error: "Failed to add note" }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("Notes POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
