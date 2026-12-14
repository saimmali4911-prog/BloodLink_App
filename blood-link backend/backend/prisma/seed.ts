import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminName = process.env.ADMIN_NAME?.trim();
  const adminPhone = process.env.ADMIN_PHONE?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  const missing: string[] = [];
  if (!adminName) missing.push("ADMIN_NAME");
  if (!adminPhone) missing.push("ADMIN_PHONE");
  if (!adminPassword) missing.push("ADMIN_PASSWORD");

  if (!adminName || !adminPhone || !adminPassword) {
    console.error(
      `Missing required environment variable(s): ${missing.join(", ")}`
    );
    process.exitCode = 1;
    return;
  }

  const existingUser = await prisma.user.findUnique({
    where: { phone: adminPhone },
    select: { id: true, role: true },
  });

  if (existingUser) {
    if (existingUser.role === Role.ADMIN) {
      console.log("Admin already exists");
      return;
    }

    console.error(
      "Cannot seed admin: a non-admin user already exists with ADMIN_PHONE"
    );
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.create({
    data: {
      name: adminName,
      phone: adminPhone,
      passwordHash,
      role: Role.ADMIN,
    },
    select: { id: true },
  });

  console.log("Admin created");
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error during seed";
    console.error(`Seed failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
