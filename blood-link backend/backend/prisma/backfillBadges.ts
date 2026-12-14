import "dotenv/config";
import { PrismaClient, ReportStatus } from "@prisma/client";
import { syncDonorRecognition } from "../src/utils/recognition";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const donorProfiles = await prisma.donorProfile.findMany({
    select: {
      userId: true,
      isVerified: true,
    },
  });

  let processed = 0;

  for (const profile of donorProfiles) {
    await prisma.$transaction(async (tx) => {
      const verifiedReport = profile.isVerified
        ? null
        : await tx.report.findFirst({
            where: {
              donorId: profile.userId,
              status: ReportStatus.VERIFIED,
            },
            select: { id: true },
          });

      await syncDonorRecognition(tx, profile.userId, {
        awardVerifiedIfEligible: profile.isVerified || Boolean(verifiedReport),
        notify: false,
      });
    });

    processed += 1;
  }

  console.log(`Backfill complete: processed ${processed} donor profile(s)`);
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Unknown error during backfill";
    console.error(`Backfill failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
