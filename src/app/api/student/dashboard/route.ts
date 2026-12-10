import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

// Returns only the signed-in student's own data. Batch and timetable are
// resolved from the student's CURRENT batchId on every request.
export async function GET() {
  const session = await requireRole(["STUDENT"]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const student = await prisma.student.findUnique({
    where: { userId: session.userId },
    include: {
      parent: { select: { name: true, phone: true } },
      batch: {
        include: {
          timetable: { orderBy: [{ classDate: "asc" }, { startTime: "asc" }] },
        },
      },
      attendance: { include: { batch: { select: { name: true, danceStyle: true } } }, orderBy: { classDate: "desc" }, take: 100 },
      mediaAssets: { include: { mediaAsset: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!student || student.status !== "ACTIVE") {
    return NextResponse.json({ error: "Student profile is unavailable" }, { status: 404 });
  }

  const media = await prisma.mediaAsset.findMany({
    where: {
      published: true,
      OR: [
        { students: { none: {} } },
        { students: { some: { studentId: student.id } } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    student: {
      id: student.id, studentId: student.studentId, name: student.name,
      dateOfBirth: student.dateOfBirth, gender: student.gender, address: student.address,
      danceStyles: student.danceStyles, admissionDate: student.admissionDate,
      photoUrl: student.photoUrl, status: student.status, 
      parent: student.parent,
      batch: student.batch ? {
        id: student.batch.id, name: student.batch.name, danceStyle: student.batch.danceStyle,
        instructor: student.batch.instructor, days: student.batch.days,
        startTime: student.batch.startTime, endTime: student.batch.endTime,
      } : null,
    },
    timetable: student.batch?.timetable ?? [],
    attendance: student.attendance,
    media,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
