import { NextResponse, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

const runClerkMiddleware = clerkMiddleware();

export default function middleware(request: NextRequest, event: Parameters<typeof runClerkMiddleware>[1]) {
  const hasClerkKeys = Boolean(
    process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  );

  if (!hasClerkKeys) {
    if (request.nextUrl.pathname.startsWith("/api/merch")) {
      return NextResponse.json(
        { error: "Clerk authentication is not configured yet." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.next();
  }

  return runClerkMiddleware(request, event);
}

export const config = {
  matcher: ["/merch/buy(.*)", "/api/merch(.*)"],
};
