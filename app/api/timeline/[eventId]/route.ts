import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { eventId } = await params;
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("work_timeline")
    .delete()
    .eq("id", eventId);

  if (error) {
    console.error("Timeline DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete timeline event" }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
