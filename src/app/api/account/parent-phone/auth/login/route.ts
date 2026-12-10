import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, requestOriginAllowed } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!requestOriginAllowed(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  try {
    const body = await request.json();
    const role = String(body.role || "").toUpperCase();
    const credential = String(body.credential || "").trim();
    const password = String(body.password || "");
    if (!(["ADMIN", "STUDENT", "PARENT"] as string[]).includes(role) || !credential || !password) return NextResponse.json({ error: "Role, credential and password are required." }, { status: 400 });
    const user = role === "ADMIN"
      ? await prisma.user.findFirst({ where: { role: "ADMIN", email: credential.toLowerCase() } })
      : role === "STUDENT"
        ? await prisma.user.findFirst({ where: { role: "STUDENT", loginId: credential.toUpperCase() } })
        : await prisma.user.findFirst({ where: { role: "PARENT", phone: credential.replace(/\D/g, "") } });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    await createSession({ userId: user.id, role: user.role });
    return NextResponse.json({ ok: true, role: user.role });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Unable to sign in. Check server configuration." }, { status: 500 });
  }
}
