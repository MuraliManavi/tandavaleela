import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";


export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const session = await requireRole(["ADMIN", "STUDENT", "PARENT"]);
  if (!session) return NextResponse.json({ error: "Sign in to view this student profile." }, { status: 401 });

  const { token } = await context.params;
  if (!token || token.length < 32 || token.length > 128) {
    return NextResponse.json({ error: "Invalid QR code." }, { status: 404 });
  }

  const student = await prisma.student.findUnique({
    where: { qrToken: token },
    include: {
      parent: { select: { id: true, userId: true, name: true, phone: true } },
      batch: { select: { name: true, danceStyle: true, instructor: true, days: true, startTime: true, endTime: true } },
    },
  });
  if (!student) return NextResponse.json({ error: "This QR code is invalid or the student record no longer exists." }, { status: 404 });

  const authorized =
    session.role === "ADMIN" ||
    (session.role === "STUDENT" && student.userId === session.userId) ||
    (session.role === "PARENT" && student.parent.userId === session.userId);

  if (!authorized) return NextResponse.json({ error: "You are not authorized to view this student profile." }, { status: 403 });

  return NextResponse.json({
    student: {
      id: student.studentId,
      name: student.name,
      danceStyle: student.danceStyles.join(" + "),
      danceStyles: student.danceStyles,
      batch: student.batch?.name ?? "Not assigned",
      status: student.status === "ACTIVE" ? "Active" : "Inactive",
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
