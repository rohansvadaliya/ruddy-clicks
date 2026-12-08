import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";
import { sendPushToUser } from "@/lib/push";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: workId } = await params;
  const supabase = createServiceClient();

  // For clients, verify this work entry belongs to them
  if (session.role === "client") {
    const { data: work } = await supabase
      .from("work")
      .select("client_id")
      .eq("id", workId)
      .single();
    if (!work || work.client_id !== session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { data, error } = await supabase
    .from("work_timeline")
    .select("id, event_title, description, event_date, created_at")
    .eq("work_id", workId)
    .order("event_date", { ascending: true, nullsFirst: false });

  if (error) {
    console.error("Timeline GET error:", error);
    return NextResponse.json({ error: "Failed to fetch timeline" }, { status: 500 });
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
    const event_title = (body.event_title ?? "").trim();
    const description = (body.description ?? "").trim();
    const event_date = body.event_date || null;

    if (!event_title) {
      return NextResponse.json({ error: "Event title is required" }, { status: 400 });
    }

    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("work_timeline")
      .insert({ work_id: workId, event_title, description, event_date })
      .select("id, event_title, description, event_date, created_at")
      .single();

    if (error) {
      console.error("Timeline POST error:", error);
      return NextResponse.json({ error: "Failed to add timeline event" }, { status: 500 });
    }

    // Notify client about new timeline event
    const { data: work } = await supabase.from("work").select("client_id, occasion, project_number").eq("id", workId).single();
    if (work) {
      sendPushToUser(work.client_id, {
        title: "Project Update",
        body: `${event_title}${work.occasion ? ` — ${work.occasion}` : ""}`,
        url: "/client/work",
      }).catch(() => {});
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("Timeline POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
