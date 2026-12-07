import { NextRequest, NextResponse } from "next/server";
import { COOKIE } from "@/lib/auth";

export async function POST(_request: NextRequest) {
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.delete(COOKIE);
  return response;
}
