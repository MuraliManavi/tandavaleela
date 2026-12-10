import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// A parent receives only children linked by Parent.userId. Each child's
// timetable is resolved from that child's current batch assignment.
export async function GET() {
  const session = await requireRole(["PARENT"]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parent = await prisma.parent.findUnique({
    where: { userId: session.userId },
    include: {
      students: {
        where: { status: "ACTIVE" },
        orderBy: { name: "asc" },
        include: {
          batch: {
            include: { timetable: { orderBy: [{ classDate: "asc" }, { startTime: "asc" }] } },
          },
          attendance: { include: { batch: { select: { name: true, danceStyle: true } } }, orderBy: { classDate: "desc" }, take: 100 },
          mediaAssets: { include: { mediaAsset: true }, orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!parent) return NextResponse.json({ error: "Parent profile not found" }, { status: 404 });
  const studentIds = parent.students.map((student) => student.id);
  const media = await prisma.mediaAsset.findMany({
    where: {
      published: true,
      OR: [
        { students: { none: {} } },
        { students: { some: { studentId: { in: studentIds } } } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    parent: { id: parent.id, name: parent.name, phone: parent.phone, address: parent.address },
    children: parent.students.map((student) => ({
      id: student.id, studentId: student.studentId, name: student.name,
      dateOfBirth: student.dateOfBirth, gender: student.gender, address: student.address,
      danceStyles: student.danceStyles, admissionDate: student.admissionDate,
      photoUrl: student.photoUrl, status: student.status,
      batch: student.batch ? {
        id: student.batch.id, name: student.batch.name, danceStyle: student.batch.danceStyle,
        instructor: student.batch.instructor, days: student.batch.days,
        startTime: student.batch.startTime, endTime: student.batch.endTime,
        timetable: student.batch.timetable,
      } : null,
      attendance: student.attendance,
    })),
    media,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
