import { NextResponse } from "next/server";
import { SESSION_COOKIE, getUserByHandle } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const handle = typeof (payload as { handle?: unknown })?.handle === "string"
    ? (payload as { handle: string }).handle.trim()
    : "";

  const user = await getUserByHandle(handle);
  if (!user) return Response.json({ error: "Unknown person" }, { status: 404 });

  const response = NextResponse.json({ user });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: user.handle,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
