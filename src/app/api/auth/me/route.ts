import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await requireRole(["ADMIN", "STUDENT", "PARENT"]);
  if (!session) return NextResponse.json({ user: null }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      role: true,
      email: true,
      phone: true,
      loginId: true,
      isActive: true,
      student: {
        select: {
          id: true, studentId: true, name: true, dateOfBirth: true, gender: true,
          address: true, danceStyles: true, admissionDate: true, status: true,
          photoUrl: true, batch: { select: { id: true, name: true, danceStyle: true, days: true, startTime: true, endTime: true } },
          parent: { select: { name: true, phone: true } },
        },
      },
      parent: {
        select: {
          id: true, name: true, phone: true, address: true,
          students: {
            where: { status: "ACTIVE" },
            select: {
              id: true, studentId: true, name: true, dateOfBirth: true, gender: true,
              danceStyles: true, admissionDate: true, status: true,
              batch: { select: { id: true, name: true, danceStyle: true, days: true, startTime: true, endTime: true } },
            },
          },
        },
      },
    },
  });

  if (!user?.isActive || user.role !== session.role) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}
