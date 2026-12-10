import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, role: true, email: true, phone: true, loginId: true, isActive: true, parent: { select: { id: true, name: true, phone: true } }, student: { select: { id: true, studentId: true, name: true } } } });
  if (!user?.isActive) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}
