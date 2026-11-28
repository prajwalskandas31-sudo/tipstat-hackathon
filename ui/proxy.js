import { NextResponse } from "next/server";

const ALLOWED = new Set(["127.0.0.1:3000", "localhost:3000"]);

// The API proxy rewrites Host, so the check against other sites (DNS rebinding) happens here.
export function proxy(request) {
  const origin = request.headers.get("origin");
  const foreign = origin && !ALLOWED.has(origin.replace(/^http:\/\//, ""));
  if (!ALLOWED.has(request.headers.get("host")) || foreign) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/demo/:path*" };
