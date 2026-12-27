import dotenv from "dotenv";
dotenv.config();

import bcrypt from "bcrypt";
import { BloodGroup, RequestStatus, Role, Urgency } from "@prisma/client";
import { prisma } from "../src/utils/prisma";
import { matchDonorsForRequest } from "../src/utils/matching";

async function main() {
  const passwordHash = await bcrypt.hash("TestUser123!", 10);

  const recipient = await prisma.user.upsert({
    where: { phone: "03001112233" },
    update: {},
    create: {
      name: "Ayesha Khan",
      phone: "03001112233",
      email: "ayesha.recipient@bloodlink.test",
      passwordHash,
      role: Role.RECIPIENT,
    },
  });

  const donor = await prisma.user.upsert({
    where: { phone: "03004445566" },
    update: {},
    create: {
      name: "Ahmed Raza",
      phone: "03004445566",
      email: "ahmed.donor@bloodlink.test",
      passwordHash,
      role: Role.DONOR,
      donorProfile: {
        create: {
          city: "Lahore",
          bloodGroup: BloodGroup.O_POS,
          isAvailable: true,
          isVerified: true,
          level: 2,
        },
      },
    },
  });

  const existingCount = await prisma.bloodRequest.count({
    where: { recipientId: recipient.id },
  });

  if (existingCount === 0) {
    const now = Date.now();
    const samples = [
      {
        city: "Lahore",
        hospital: "City Care Hospital",
        bloodGroup: BloodGroup.B_POS,
        unitsNeeded: 2,
        requiredAt: new Date(now + 6 * 3_600_000),
        urgency: Urgency.URGENT,
        note: "Patient is scheduled for surgery this evening. Please bring your CNIC.",
        status: RequestStatus.OPEN,
      },
      {
        city: "Lahore",
        hospital: "Green Valley Medical Centre",
        bloodGroup: BloodGroup.O_POS,
        unitsNeeded: 1,
        requiredAt: new Date(now + 24 * 3_600_000),
        urgency: Urgency.NORMAL,
        note: "Routine transfusion support needed tomorrow morning.",
        status: RequestStatus.OPEN,
      },
      {
        city: "Lahore",
        hospital: "Services Hospital",
        bloodGroup: BloodGroup.A_POS,
        unitsNeeded: 3,
        requiredAt: new Date(now + 10 * 3_600_000),
        urgency: Urgency.URGENT,
        note: "Emergency trauma ward requirement.",
        status: RequestStatus.OPEN,
      },
      {
        city: "Lahore",
        hospital: "Jinnah Hospital",
        bloodGroup: BloodGroup.AB_POS,
        unitsNeeded: 1,
        requiredAt: new Date(now - 48 * 3_600_000),
        urgency: Urgency.NORMAL,
        note: "Completed transfusion.",
        status: RequestStatus.FULFILLED,
      },
    ];

    for (const s of samples) {
      await prisma.$transaction(async (tx) => {
        const created = await tx.bloodRequest.create({
          data: {
            recipientId: recipient.id,
            ...s,
          },
        });
        if (created.status === RequestStatus.OPEN) {
          await matchDonorsForRequest(tx, created);
        }
      });
    }
    console.log("Created 4 sample blood requests.");
  } else {
    console.log(`Sample requests already exist (${existingCount}).`);
  }

  console.log("Test Recipient -> Phone: 03001112233 | Password: TestUser123!");
  console.log("Test Donor     -> Phone: 03004445566 | Password: TestUser123!");
  console.log(`Recipient ID: ${recipient.id}, Donor ID: ${donor.id}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
