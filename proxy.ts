import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "ruddy-dev-secret-change-in-production"
);

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("ruddy_session")?.value;

  if (pathname === "/" || pathname === "/login") {
    if (token) {
      try {
        const { payload } = await jwtVerify(token, secret);
        if (payload.role === "admin")
          return NextResponse.redirect(new URL("/admin/dashboard", req.url));
        if (payload.role === "client")
          return NextResponse.redirect(new URL("/client/dashboard", req.url));
      } catch {}
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/client")) {
    if (!token)
      return NextResponse.redirect(new URL("/login", req.url));
    try {
      const { payload } = await jwtVerify(token, secret);
      if (pathname.startsWith("/admin") && payload.role !== "admin")
        return NextResponse.redirect(new URL("/login", req.url));
      if (pathname.startsWith("/client") && payload.role !== "client")
        return NextResponse.redirect(new URL("/login", req.url));
    } catch {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico).*)"],
};
