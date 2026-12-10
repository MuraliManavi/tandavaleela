import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function PATCH(request: NextRequest) {
  const session = await requireRole(["PARENT"]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { phone } = await request.json();
  const nextPhone = String(phone || "").replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(nextPhone)) return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number" }, { status: 400 });
  try {
    const parent = await prisma.parent.findUnique({ where: { userId: session.userId } });
    if (!parent) return NextResponse.json({ error: "Parent profile not found" }, { status: 404 });
    if (parent.phone === nextPhone) return NextResponse.json({ ok: true, phone: nextPhone });
    await prisma.$transaction([
      prisma.parent.update({ where: { id: parent.id }, data: { phone: nextPhone } }),
      prisma.user.update({ where: { id: session.userId }, data: { phone: nextPhone } }),
    ]);
    return NextResponse.json({ ok: true, phone: nextPhone, verificationRequired: true, message: "Number changed. Verify the new number with OTP before production use." });
  } catch { return NextResponse.json({ error: "This mobile number is already registered" }, { status: 409 }); }
}
