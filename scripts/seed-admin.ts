import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 12) {
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in .env."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, isActive: true },
    create: {
      role: "ADMIN",
      email,
      passwordHash,
    },
  });

  console.log("Admin account created or updated:", email);

  const defaults = [
    {
      name: "Batch 1",
      danceStyle: "kuchipudi",
      days: ["Monday", "Wednesday", "Friday"],
      capacity: 20,
    },
    {
      name: "Batch 2",
      danceStyle: "Western Dance",
      days: ["Tuesday", "Thursday", "Saturday"],
      capacity: 20,
    },
    {
      name: "Batch 3",
      danceStyle: "kuchipudi",
      days: ["Saturday", "Sunday"],
      capacity: 15,
    },
    {
      name: "Batch 4",
      danceStyle: "Western Dance",
      days: ["Monday", "Wednesday"],
      capacity: 15,
    },
  ];

  for (const batch of defaults) {
    await prisma.batch.upsert({
      where: { name: batch.name },
      update: {},
      create: batch,
    });
  }

  console.log("Four default batches created or verified.");
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });