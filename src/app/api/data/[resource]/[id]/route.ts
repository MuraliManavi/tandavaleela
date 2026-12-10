import { NextRequest, NextResponse } from "next/server";
import { Role, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole, requestOriginAllowed } from "@/lib/auth";

const resources = ["students", "parents", "batches", "timetable", "attendance", "media"] as const;
type Resource = (typeof resources)[number];
const styles = ["kuchipudi", "Western Dance"];

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function validDate(value: unknown): Date | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id } = await context.params;
  if (!resources.includes(resource as Resource)) return fail("Unknown resource", 404);
  const session = await requireRole([Role.ADMIN]);
  if (!session) return fail("Unauthorized", 401);

  try {
    let record: unknown = null;
    switch (resource as Resource) {
      case "students":
        record = await prisma.student.findUnique({ where: { id }, include: { parent: true, batch: true } });
        break;
      case "parents":
        record = await prisma.parent.findUnique({ where: { id }, include: { students: true } });
        break;
      case "batches":
        record = await prisma.batch.findUnique({ where: { id }, include: { students: true, _count: { select: { students: true } } } });
        break;
      case "timetable":
        record = await prisma.timetable.findUnique({ where: { id }, include: { batch: true } });
        break;
      case "attendance":
        record = await prisma.attendance.findUnique({ where: { id }, include: { student: true, batch: true } });
        break;
      case "media":
        record = await prisma.mediaAsset.findUnique({ where: { id }, include: { students: { include: { student: true } } } });
        break;
    }
    return record ? NextResponse.json(record) : fail("Record not found", 404);
  } catch (error) {
    console.error("GET resource record error:", error);
    return fail("Could not load record", 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id } = await context.params;
  if (!resources.includes(resource as Resource)) return fail("Unknown resource", 404);
  if (!requestOriginAllowed(request)) return fail("Invalid request origin", 403);
  const session = await requireRole([Role.ADMIN]);
  if (!session) return fail("Unauthorized", 401);

  try {
    const body = await request.json() as Record<string, unknown>;
    let result: unknown;

    switch (resource as Resource) {
      case "students": {
        const current = await prisma.student.findUnique({ where: { id }, select: { id: true, batchId: true, danceStyles: true } });
        if (!current) return fail("Student not found", 404);
        const data: Prisma.StudentUpdateInput = {};
        if (body.name !== undefined) {
          const name = String(body.name).trim();
          if (!name || name.length > 100) return fail("Enter a valid student name");
          data.name = name;
        }
        if (body.dateOfBirth !== undefined) {
          const date = body.dateOfBirth ? validDate(body.dateOfBirth) : null;
          if (body.dateOfBirth && !date) return fail("Enter a valid date of birth");
          data.dateOfBirth = date;
        }
        if (body.gender !== undefined) data.gender = body.gender ? String(body.gender) : null;
        if (body.address !== undefined) data.address = body.address ? String(body.address) : null;
        if (body.photoUrl !== undefined) data.photoUrl = body.photoUrl ? String(body.photoUrl) : null;
        if (body.status !== undefined) {
          if (!["ACTIVE", "INACTIVE"].includes(String(body.status))) return fail("Invalid student status");
          data.status = body.status as "ACTIVE" | "INACTIVE";
        }
        let stylesToSave = current.danceStyles;
        if (body.danceStyles !== undefined) {
          if (!Array.isArray(body.danceStyles) || body.danceStyles.length === 0 || body.danceStyles.some((v) => !styles.includes(String(v)))) return fail("Select kuchipudi, Western Dance, or both");
          stylesToSave = [...new Set(body.danceStyles.map(String))];
          data.danceStyles = stylesToSave;
        }
        if (body.batchId !== undefined) {
          const nextBatchId = body.batchId ? String(body.batchId) : null;
          if (nextBatchId) {
            const batch = await prisma.batch.findUnique({ where: { id: nextBatchId }, include: { _count: { select: { students: true } } } });
            if (!batch || batch.status !== "ACTIVE") return fail("Selected batch is unavailable", 404);
            if (!stylesToSave.includes(batch.danceStyle)) return fail("The selected batch does not match the student's dance style");
            if (current.batchId !== nextBatchId && batch._count.students >= batch.capacity) return fail("The selected batch has reached capacity", 409);
            data.batch = { connect: { id: nextBatchId } };
          } else data.batch = { disconnect: true };
        }
        result = await prisma.student.update({ where: { id }, data, include: { parent: { select: { id: true, name: true, phone: true } }, batch: true } });
        break;
      }
      case "parents": {
        const current = await prisma.parent.findUnique({ where: { id }, select: { id: true, userId: true } });
        if (!current) return fail("Parent not found", 404);
        const data: Prisma.ParentUpdateInput = {};
        if (body.name !== undefined) {
          const name = String(body.name).trim();
          if (!name) return fail("Parent name is required");
          data.name = name;
        }
        if (body.phone !== undefined) {
          const phone = String(body.phone);
          if (!/^[6-9]\d{9}$/.test(phone)) return fail("Enter a valid 10-digit Indian mobile number");
          result = await prisma.$transaction(async (tx) => {
            await tx.user.update({ where: { id: current.userId }, data: { phone } });
            return tx.parent.update({ where: { id }, data: { ...data, phone }, include: { students: true } });
          });
          break;
        }
        if (body.address !== undefined) data.address = body.address ? String(body.address) : null;
        result = await prisma.parent.update({ where: { id }, data, include: { students: true } });
        break;
      }
      case "batches": {
        const current = await prisma.batch.findUnique({ where: { id }, include: { _count: { select: { students: true } } } });
        if (!current) return fail("Batch not found", 404);
        const data: Prisma.BatchUpdateInput = {};
        if (body.name !== undefined) {
          const name = String(body.name).trim();
          if (!name) return fail("Batch name is required");
          data.name = name;
        }
        const danceStyle = body.danceStyle === undefined ? current.danceStyle : String(body.danceStyle);
        if (!styles.includes(danceStyle)) return fail("Select kuchipudi or Western Dance");
        if (body.danceStyle !== undefined) data.danceStyle = danceStyle;
        if (body.instructor !== undefined) data.instructor = body.instructor ? String(body.instructor) : null;
        if (body.days !== undefined) {
          if (!Array.isArray(body.days)) return fail("Invalid batch days");
          data.days = body.days.map(String);
        }
        if (body.startTime !== undefined) data.startTime = body.startTime ? String(body.startTime) : null;
        if (body.endTime !== undefined) data.endTime = body.endTime ? String(body.endTime) : null;
        if (body.capacity !== undefined) {
          const capacity = Number(body.capacity);
          if (!Number.isInteger(capacity) || capacity < current._count.students || capacity > 200 || capacity < 1) return fail("Capacity cannot be lower than current enrollment and must be between 1 and 200");
          data.capacity = capacity;
        }
        if (body.monthlyFee !== undefined) {
          const fee = Number(body.monthlyFee);
          if (!Number.isFinite(fee) || fee < 0) return fail("Enter a valid monthly fee");
          data.monthlyFee = fee;
        }
        if (body.status !== undefined) {
          if (!["ACTIVE", "INACTIVE"].includes(String(body.status))) return fail("Invalid batch status");
          data.status = body.status as "ACTIVE" | "INACTIVE";
        }
        if (body.studentIds !== undefined) {
          if (!Array.isArray(body.studentIds)) return fail("Invalid student selection");
          const studentIds = [...new Set(body.studentIds.map(String))];
          if (studentIds.length > Number(body.capacity ?? current.capacity)) return fail("Selected students exceed batch capacity", 409);
          const students = await prisma.student.findMany({ where: { id: { in: studentIds } }, select: { id: true, danceStyles: true, status: true } });
          if (students.length !== studentIds.length || students.some((student) => student.status !== "ACTIVE" || !student.danceStyles.includes(danceStyle))) return fail("Every selected student must be active and match the batch dance style");
          result = await prisma.$transaction(async (tx) => {
            const updated = await tx.batch.update({ where: { id }, data });
            await tx.student.updateMany({ where: { batchId: id, id: { notIn: studentIds } }, data: { batchId: null } });
            if (studentIds.length) await tx.student.updateMany({ where: { id: { in: studentIds } }, data: { batchId: id } });
            return tx.batch.findUnique({ where: { id: updated.id }, include: { _count: { select: { students: true } } } });
          });
          break;
        }
        result = await prisma.batch.update({ where: { id }, data, include: { _count: { select: { students: true } } } });
        break;
      }
      case "timetable": {
        const current = await prisma.timetable.findUnique({ where: { id } });
        if (!current) return fail("Timetable entry not found", 404);
        const batchId = body.batchId === undefined ? current.batchId : String(body.batchId);
        const classDate = body.classDate === undefined ? current.classDate : validDate(body.classDate);
        const startTime = body.startTime === undefined ? current.startTime : String(body.startTime);
        const endTime = body.endTime === undefined ? current.endTime : String(body.endTime);
        if (!classDate || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || startTime >= endTime) return fail("Enter a valid class date and time range");
        const batch = await prisma.batch.findUnique({ where: { id: batchId } });
        if (!batch || batch.status !== "ACTIVE") return fail("Selected batch is unavailable");
        result = await prisma.timetable.update({ where: { id }, data: { batchId, classDate, startTime, endTime, ...(body.instructor !== undefined ? { instructor: body.instructor ? String(body.instructor) : null } : {}), ...(body.room !== undefined ? { room: body.room ? String(body.room) : null } : {}), ...(body.notes !== undefined ? { notes: body.notes ? String(body.notes) : null } : {}) }, include: { batch: true } });
        break;
      }
      case "attendance": {
        const data: Prisma.AttendanceUpdateInput = {};
        if (body.status !== undefined) {
          if (!["PRESENT", "ABSENT"].includes(String(body.status))) return fail("Invalid attendance status");
          data.status = body.status as "PRESENT" | "ABSENT";
        }
        if (body.method !== undefined) data.method = body.method === "QR" ? "QR" : "MANUAL";
        result = await prisma.attendance.update({ where: { id }, data, include: { student: true, batch: true } });
        break;
      }
      case "media": {
        const data: Prisma.MediaAssetUpdateInput = {};
        if (body.title !== undefined) {
          const title = String(body.title).trim();
          if (!title) return fail("Media title is required");
          data.title = title;
        }
        if (body.category !== undefined) data.category = String(body.category);
        if (body.published !== undefined) data.published = Boolean(body.published);
        if (Array.isArray(body.studentIds)) {
          const ids = [...new Set(body.studentIds.map(String))];
          const students = await prisma.student.findMany({ where: { id: { in: ids } }, select: { id: true } });
          if (students.length !== ids.length) return fail("One or more selected students were not found", 404);
          result = await prisma.$transaction(async (tx) => {
            await tx.mediaStudent.deleteMany({ where: { mediaAssetId: id } });
            if (ids.length) await tx.mediaStudent.createMany({ data: ids.map((studentId) => ({ mediaAssetId: id, studentId })) });
            return tx.mediaAsset.update({ where: { id }, data, include: { students: { include: { student: true } } } });
          });
          break;
        }
        result = await prisma.mediaAsset.update({ where: { id }, data, include: { students: { include: { student: true } } } });
        break;
      }
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("PATCH resource record error:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("A record with this unique information already exists", 409);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Record not found", 404);
    return fail("Could not update record", 400);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id } = await context.params;
  if (!resources.includes(resource as Resource)) return fail("Unknown resource", 404);
  if (!requestOriginAllowed(request)) return fail("Invalid request origin", 403);
  const session = await requireRole([Role.ADMIN]);
  if (!session) return fail("Unauthorized", 401);

  try {
    switch (resource as Resource) {
      case "students": {
        const student = await prisma.student.findUnique({ where: { id }, select: { userId: true } });
        if (!student) return fail("Student not found", 404);
        await prisma.$transaction(async (tx) => {
          await tx.student.delete({ where: { id } });
          if (student.userId) await tx.user.deleteMany({ where: { id: student.userId } });
        });
        break;
      }
      case "parents": {
        const parent = await prisma.parent.findUnique({ where: { id }, include: { _count: { select: { students: true } } } });
        if (!parent) return fail("Parent not found", 404);
        if (parent._count.students > 0) return fail("Cannot delete a parent while students are linked. Reassign or remove the students first.", 409);
        await prisma.$transaction(async (tx) => {
          await tx.parent.delete({ where: { id } });
          await tx.user.deleteMany({ where: { id: parent.userId } });
        });
        break;
      }
      case "batches":
        await prisma.batch.delete({ where: { id } });
        break;
      case "timetable":
        await prisma.timetable.delete({ where: { id } });
        break;
      case "attendance":
        await prisma.attendance.delete({ where: { id } });
        break;
      case "media":
        await prisma.mediaAsset.delete({ where: { id } });
        break;
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE resource record error:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail("Record not found", 404);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") return fail("This record is still referenced by other records", 409);
    return fail("Could not delete record", 400);
  }
}
