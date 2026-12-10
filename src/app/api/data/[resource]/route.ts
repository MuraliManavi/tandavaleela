import { NextRequest, NextResponse } from "next/server";
import { Role, Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireRole, requestOriginAllowed } from "@/lib/auth";

const adminOnly = [
  "students",
  "parents",
  "batches",
  "timetable",
  "attendance",
  "media",
];

const supportedDanceStyles = ["kuchipudi", "Western Dance"];

const mediaInclude = {
  students: {
    include: {
      student: {
        select: {
          id: true,
          studentId: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.MediaAssetInclude;

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;

  if (!adminOnly.includes(resource)) {
    return errorResponse("Unknown resource", 404);
  }

  const allowedRoles: Role[] =
    resource === "media" ||
    resource === "students" ||
    resource === "attendance"
      ? [Role.ADMIN, Role.STUDENT, Role.PARENT]
      : [Role.ADMIN];

  const session = await requireRole(allowedRoles);

  if (!session) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    if (resource === "students") {
      if (session.role === Role.ADMIN) {
        const students = await prisma.student.findMany({
          include: {
            parent: {
              select: {
                id: true,
                name: true,
                phone: true,
              },
            },
            batch: true,
          },
          orderBy: { createdAt: "desc" },
        });

        return NextResponse.json(students);
      }

      if (session.role === Role.STUDENT) {
        const students = await prisma.student.findMany({
          where: { userId: session.userId },
          include: { batch: true },
        });

        return NextResponse.json(students);
      }

      const parent = await prisma.parent.findUnique({
        where: { userId: session.userId },
        select: { id: true },
      });

      const students = parent
        ? await prisma.student.findMany({
            where: {
              parentId: parent.id,
              status: "ACTIVE",
            },
            include: { batch: true },
          })
        : [];

      return NextResponse.json(students);
    }

    if (resource === "parents") {
      const parents = await prisma.parent.findMany({
        include: {
          students: {
            select: {
              id: true,
              studentId: true,
              name: true,
              batch: {
                select: { name: true },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      });

      return NextResponse.json(parents);
    }

    if (resource === "batches") {
      const batches = await prisma.batch.findMany({
        include: {
          _count: {
            select: { students: true },
          },
        },
        orderBy: { name: "asc" },
      });

      return NextResponse.json(batches);
    }

    if (resource === "timetable") {
      if (session.role === Role.ADMIN) {
        const timetable = await prisma.timetable.findMany({
          include: { batch: true },
          orderBy: [
            { classDate: "asc" },
            { startTime: "asc" },
          ],
        });

        return NextResponse.json(timetable);
      }

      const studentWhere: Prisma.StudentWhereInput =
        session.role === Role.STUDENT
          ? { userId: session.userId }
          : { parent: { userId: session.userId } };

      const linked = await prisma.student.findMany({
        where: studentWhere,
        select: { batchId: true },
      });

      const batchIds = linked
        .map((student) => student.batchId)
        .filter((id): id is string => Boolean(id));

      const timetable = await prisma.timetable.findMany({
        where: {
          batchId: { in: batchIds },
        },
        include: { batch: true },
        orderBy: [
          { classDate: "asc" },
          { startTime: "asc" },
        ],
      });

      return NextResponse.json(timetable);
    }

    if (resource === "attendance") {
      if (session.role === Role.ADMIN) {
        const attendance = await prisma.attendance.findMany({
          include: {
            student: {
              select: {
                studentId: true,
                name: true,
              },
            },
            batch: {
              select: { name: true },
            },
          },
          orderBy: { classDate: "desc" },
        });

        return NextResponse.json(attendance);
      }

      const studentWhere: Prisma.StudentWhereInput =
        session.role === Role.STUDENT
          ? { userId: session.userId }
          : { parent: { userId: session.userId } };

      const records = await prisma.attendance.findMany({
        where: {
          student: studentWhere,
        },
        include: {
          student: {
            select: {
              studentId: true,
              name: true,
            },
          },
          batch: {
            select: { name: true },
          },
        },
        orderBy: { classDate: "desc" },
      });

      return NextResponse.json(records);
    }

    // GALLERY
    if (session.role === Role.ADMIN) {
      const media = await prisma.mediaAsset.findMany({
        include: mediaInclude,
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json(media);
    }

    const linkedStudents = await prisma.student.findMany({
      where:
        session.role === Role.STUDENT
          ? { userId: session.userId }
          : {
              parent: { userId: session.userId },
              status: "ACTIVE",
            },
      select: { id: true },
    });

    const linkedIds = linkedStudents.map((student) => student.id);

    const media = await prisma.mediaAsset.findMany({
      where: {
        published: true,
        OR: [
          { students: { none: {} } },
          {
            students: {
              some: {
                studentId: { in: linkedIds },
              },
            },
          },
        ],
      },
      include: mediaInclude,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(media);
  } catch (error) {
    console.error("GET resource error:", error);
    return errorResponse("Could not load records", 500);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;

  if (!adminOnly.includes(resource)) {
    return errorResponse("Unknown resource", 404);
  }

  if (!requestOriginAllowed(request)) {
    return errorResponse("Invalid request origin", 403);
  }

  const session = await requireRole([Role.ADMIN]);

  if (!session) {
    return errorResponse("Unauthorized", 401);
  }

  try {
    const body = await request.json();

    let result: unknown;

    // CREATE STUDENT
    if (resource === "students") {
      const required = [
        "studentId",
        "parentId",
        "name",
        "admissionDate",
        "loginPassword",
      ];

      if (required.some((key) => !body[key])) {
        return errorResponse(
          "Student ID, parent, name, admission date and login password are required"
        );
      }

      const studentId = String(body.studentId)
        .trim()
        .toUpperCase();

      const name = String(body.name).trim();

      const danceStyles: string[] = Array.isArray(body.danceStyles)
        ? [...new Set<string>(body.danceStyles.map(String))]
        : [];

      if (
        !/^[A-Z0-9-]{3,24}$/.test(studentId) ||
        !name ||
        name.length > 100
      ) {
        return errorResponse("Enter a valid student ID and name");
      }

      if (
        danceStyles.length === 0 ||
        danceStyles.some(
          (style) => !supportedDanceStyles.includes(style)
        )
      ) {
        return errorResponse(
          "Select kuchipudi, Western Dance, or both"
        );
      }

      if (String(body.loginPassword).length < 10) {
        return errorResponse(
          "Student password must contain at least 10 characters"
        );
      }

      const admissionDate = new Date(body.admissionDate);

      const dateOfBirth = body.dateOfBirth
        ? new Date(body.dateOfBirth)
        : null;

      if (
        Number.isNaN(admissionDate.getTime()) ||
        (dateOfBirth && Number.isNaN(dateOfBirth.getTime()))
      ) {
        return errorResponse("Enter valid student dates");
      }

      const parent = await prisma.parent.findUnique({
        where: { id: String(body.parentId) },
        select: { id: true },
      });

      if (!parent) {
        return errorResponse(
          "Selected parent account does not exist",
          404
        );
      }

      const batchId = body.batchId
        ? String(body.batchId)
        : null;

      if (batchId) {
        const batch = await prisma.batch.findUnique({
          where: { id: batchId },
          include: {
            _count: {
              select: { students: true },
            },
          },
        });

        if (!batch || batch.status !== "ACTIVE") {
          return errorResponse(
            "Selected batch is unavailable"
          );
        }

        if (!danceStyles.includes(batch.danceStyle)) {
          return errorResponse(
            "The selected batch does not match the student's dance style"
          );
        }

        if (batch._count.students >= batch.capacity) {
          return errorResponse(
            "The selected batch has reached capacity",
            409
          );
        }
      }

      const bcrypt = await import("bcryptjs");

      const qrToken = randomBytes(32).toString("base64url");
      const passwordHash = await bcrypt.hash(
        String(body.loginPassword),
        12
      );

      result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            role: Role.STUDENT,
            loginId: studentId,
            passwordHash,
          },
        });

        return tx.student.create({
          data: {
            studentId,
            name,
            parentId: parent.id,
            userId: user.id,
            dateOfBirth,
            gender: body.gender ? String(body.gender) : null,
            address: body.address ? String(body.address) : null,
            danceStyles,
            batchId,
            admissionDate,
            photoUrl: body.photoUrl
              ? String(body.photoUrl)
              : null,
            qrToken,
            status:
              body.status === "INACTIVE"
                ? "INACTIVE"
                : "ACTIVE",
          },
          include: {
            parent: {
              select: {
                id: true,
                name: true,
                phone: true,
              },
            },
            batch: true,
          },
        });
      });
    }

    // CREATE PARENT
    else if (resource === "parents") {
      const name = String(body.name || "").trim();
      const phone = String(body.phone || "");
      const password = String(body.password || "");

      if (
        !name ||
        !/^[6-9]\d{9}$/.test(phone) ||
        password.length < 10
      ) {
        return errorResponse(
          "Parent name, valid mobile and password (10+ characters) are required"
        );
      }

      const bcrypt = await import("bcryptjs");

      result = await prisma.parent.create({
        data: {
          name,
          phone,
          address: body.address
            ? String(body.address)
            : null,
          user: {
            create: {
              role: Role.PARENT,
              phone,
              passwordHash: await bcrypt.hash(password, 12),
            },
          },
        },
      });
    }

    // CREATE BATCH
    else if (resource === "batches") {
      const name = String(body.name || "").trim();
      const danceStyle = String(body.danceStyle || "");

      if (
        !name ||
        !supportedDanceStyles.includes(danceStyle)
      ) {
        return errorResponse(
          "Batch name and a supported dance style are required"
        );
      }

      const capacity = Number(body.capacity ?? 20);
      const monthlyFee = Number(
        body.monthlyFee ?? body.fee ?? 0
      );

      if (
        !Number.isInteger(capacity) ||
        capacity < 1 ||
        capacity > 200 ||
        !Number.isFinite(monthlyFee) ||
        monthlyFee < 0
      ) {
        return errorResponse(
          "Enter a valid batch capacity and monthly fee"
        );
      }

      result = await prisma.batch.create({
        data: {
          name,
          danceStyle,
          instructor: body.instructor
            ? String(body.instructor)
            : null,
          days: Array.isArray(body.days)
            ? body.days.map(String)
            : [],
          startTime: body.startTime
            ? String(body.startTime)
            : null,
          endTime: body.endTime
            ? String(body.endTime)
            : null,
          capacity,
          monthlyFee,
        },
      });
    }

    // CREATE TIMETABLE
    else if (resource === "timetable") {
      if (
        !body.batchId ||
        !body.classDate ||
        !body.startTime ||
        !body.endTime
      ) {
        return errorResponse(
          "Batch, date and class times are required"
        );
      }

      const classDate = new Date(body.classDate);
      const startTime = String(body.startTime);
      const endTime = String(body.endTime);

      if (
        Number.isNaN(classDate.getTime()) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
        startTime >= endTime
      ) {
        return errorResponse(
          "Enter a valid date and class time range"
        );
      }

      const batch = await prisma.batch.findUnique({
        where: { id: String(body.batchId) },
      });

      if (!batch || batch.status !== "ACTIVE") {
        return errorResponse(
          "Selected batch is unavailable"
        );
      }

      const dayStart = new Date(classDate);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(classDate);
      dayEnd.setHours(23, 59, 59, 999);

      const existing = await prisma.timetable.findMany({
        where: {
          classDate: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });

      const instructor = String(
        body.instructor || ""
      ).trim().toLowerCase();

      const room = String(body.room || "")
        .trim()
        .toLowerCase();

      const overlaps = existing.some((item) => {
        const timeOverlap =
          item.startTime < endTime &&
          startTime < item.endTime;

        const instructorConflict =
          instructor &&
          item.instructor?.trim().toLowerCase() === instructor;

        const roomConflict =
          room &&
          item.room?.trim().toLowerCase() === room;

        return (
          timeOverlap &&
          Boolean(instructorConflict || roomConflict)
        );
      });

      if (overlaps) {
        return errorResponse(
          "Schedule conflict: instructor or room is already assigned during this time",
          409
        );
      }

      result = await prisma.timetable.create({
        data: {
          batchId: String(body.batchId),
          classDate,
          startTime,
          endTime,
          instructor: body.instructor
            ? String(body.instructor)
            : null,
          room: body.room
            ? String(body.room)
            : null,
          notes: body.notes
            ? String(body.notes)
            : null,
        },
      });
    }

    // CREATE / UPDATE ATTENDANCE
    else if (resource === "attendance") {
      if (
        !body.studentId ||
        !body.batchId ||
        !body.classDate ||
        !["PRESENT", "ABSENT"].includes(
          String(body.status)
        )
      ) {
        return errorResponse(
          "Student, batch, date and valid attendance status are required"
        );
      }

      const student = await prisma.student.findUnique({
        where: { id: String(body.studentId) },
        select: {
          id: true,
          batchId: true,
          status: true,
        },
      });

      if (
        !student ||
        student.status !== "ACTIVE" ||
        student.batchId !== String(body.batchId)
      ) {
        return errorResponse(
          "Student is not actively assigned to this batch"
        );
      }

      const classDate = new Date(body.classDate);

      if (Number.isNaN(classDate.getTime())) {
        return errorResponse(
          "Enter a valid attendance date"
        );
      }

      classDate.setHours(0, 0, 0, 0);

      const attendanceStatus =
        body.status === "PRESENT" ? "PRESENT" : "ABSENT";

      const method = body.method === "QR" ? "QR" : "MANUAL";

      result = await prisma.attendance.upsert({
        where: {
          studentId_classDate: {
            studentId: student.id,
            classDate,
          },
        },
        create: {
          studentId: student.id,
          batchId: String(body.batchId),
          classDate,
          status: attendanceStatus,
          method,
        },
        update: {
          batchId: String(body.batchId),
          status: attendanceStatus,
          method,
        },
      });
    }

    // CREATE GALLERY MEDIA
    else if (resource === "media") {
      if (!body.title || !body.url || !body.mimeType) {
        return errorResponse(
          "Media title, URL and MIME type are required"
        );
      }

      const mimeType = String(body.mimeType);

      if (
        !(
          mimeType.startsWith("image/") ||
          mimeType.startsWith("video/")
        )
      ) {
        return errorResponse(
          "Only image and video media are supported",
          415
        );
      }

      const sizeBytes = Number(body.sizeBytes || 0);

      if (
        !Number.isInteger(sizeBytes) ||
        sizeBytes < 0 ||
        sizeBytes > 1024 * 1024 * 1024
      ) {
        return errorResponse("Invalid media size");
      }

      result = await prisma.mediaAsset.create({
        data: {
          title: String(body.title).trim(),
          category: String(body.category || "General"),
          kind: mimeType.startsWith("video/")
            ? "VIDEO"
            : "IMAGE",
          url: String(body.url),
          mimeType,
          sizeBytes,
          published: Boolean(body.published),
          uploadedBy: session.userId,
        },
      });
    } else {
      return errorResponse("Unknown resource", 404);
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST resource error:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return errorResponse(
        "A record with this unique information already exists",
        409
      );
    }

    return errorResponse(
      "Could not create record. Check unique fields and references.",
      400
    );
  }
}