import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const COOKIE = "tl_session";
const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(value);
};

export type Session = { userId: string; role: "ADMIN" | "STUDENT" | "PARENT" };
export async function createSession(user: Session) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("8h").sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 8 * 60 * 60 });
}
export async function getSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.userId !== "string" || !["ADMIN", "STUDENT", "PARENT"].includes(String(payload.role))) return null;
    return { userId: payload.userId, role: payload.role as Session["role"] };
  } catch { return null; }
}
export async function requireRole(roles: Session["role"][]) {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, role: true, isActive: true } });
  if (!user?.isActive || user.role !== session.role) return null;
  return session;
}
export function unauthorized() { return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); }
export function forbidden() { return NextResponse.json({ error: "Forbidden" }, { status: 403 }); }
export function clearSession(response: NextResponse) {
  response.cookies.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}
export function requestOriginAllowed(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.get("host"); } catch { return false; }
}
