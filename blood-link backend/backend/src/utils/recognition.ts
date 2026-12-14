import { Prisma } from "@prisma/client";
import { createNotification } from "./notifications";

export interface DonorLevelDefinition {
  level: number;
  name: string;
  minDonations: number;
  maxDonations: number | null;
}

/**
 * Donor recognition levels based on confirmed donation count.
 * Recognition only — no payments or financial rewards.
 */
export const DONOR_LEVELS: readonly DonorLevelDefinition[] = [
  { level: 1, name: "New donor", minDonations: 0, maxDonations: 2 },
  { level: 2, name: "Regular donor", minDonations: 3, maxDonations: 4 },
  { level: 3, name: "Level 3 donor", minDonations: 5, maxDonations: null },
] as const;

export const BADGE_THRESHOLDS = {
  FIRST_DONATION: 1,
  REGULAR_DONOR: 3,
  LEVEL_3: 5,
} as const;

export const BADGE_DEFINITIONS = {
  VERIFIED_DONOR: {
    code: "VERIFIED_DONOR",
    name: "Verified Donor",
    description: "Blood group report verified by an administrator",
  },
  FIRST_DONATION: {
    code: "FIRST_DONATION",
    name: "First Donation",
    description: "Completed your first confirmed blood donation",
  },
  REGULAR_DONOR: {
    code: "REGULAR_DONOR",
    name: "Regular Donor",
    description: "Completed 3 confirmed blood donations",
  },
  LEVEL_3: {
    code: "LEVEL_3",
    name: "Level 3 Donor",
    description: "Completed 5 or more confirmed blood donations",
  },
} as const;

export type BadgeCode = keyof typeof BADGE_DEFINITIONS;

export interface DonorProgressSummary {
  level: number;
  levelName: string;
  confirmedDonations: number;
  donationsForNextLevel: number;
}

export function computeDonorLevelProgress(
  confirmedDonations: number
): DonorProgressSummary {
  const count = Math.max(0, confirmedDonations);

  let currentIndex = 0;
  for (let i = 0; i < DONOR_LEVELS.length; i++) {
    const def = DONOR_LEVELS[i];
    const withinMax =
      def.maxDonations === null || count <= def.maxDonations;
    if (count >= def.minDonations && withinMax) {
      currentIndex = i;
      break;
    }
  }

  const current = DONOR_LEVELS[currentIndex];
  const next = DONOR_LEVELS[currentIndex + 1] ?? null;
  const donationsForNextLevel = next
    ? Math.max(0, next.minDonations - count)
    : 0;

  return {
    level: current.level,
    levelName: current.name,
    confirmedDonations: count,
    donationsForNextLevel,
  };
}

async function awardBadgesIfMissing(
  tx: Prisma.TransactionClient,
  userId: string,
  codes: BadgeCode[],
  notify: boolean
): Promise<void> {
  if (codes.length === 0) return;

  const existing = await tx.badge.findMany({
    where: {
      userId,
      code: { in: codes },
    },
    select: { code: true },
  });

  const existingSet = new Set(existing.map((b) => b.code));
  const newCodes = codes.filter((code) => !existingSet.has(code));

  if (newCodes.length === 0) return;

  await tx.badge.createMany({
    data: newCodes.map((code) => ({
      userId,
      code: BADGE_DEFINITIONS[code].code,
      name: BADGE_DEFINITIONS[code].name,
      description: BADGE_DEFINITIONS[code].description,
    })),
    skipDuplicates: true,
  });

  if (notify) {
    for (const code of newCodes) {
      const badge = BADGE_DEFINITIONS[code];
      await createNotification(
        tx,
        userId,
        `Badge earned: ${badge.name}`,
        badge.description,
        "BADGE_EARNED",
        badge.code
      );
    }
  }
}

export async function awardBadgeIfMissing(
  tx: Prisma.TransactionClient,
  userId: string,
  code: BadgeCode,
  options?: { notify?: boolean }
): Promise<void> {
  await awardBadgesIfMissing(tx, userId, [code], options?.notify ?? true);
}

export async function syncDonorRecognition(
  tx: Prisma.TransactionClient,
  donorId: string,
  options?: { awardVerifiedIfEligible?: boolean; notify?: boolean }
): Promise<DonorProgressSummary> {
  const confirmedDonations = await tx.donation.count({
    where: { donorId },
  });

  const progress = computeDonorLevelProgress(confirmedDonations);

  await tx.donorProfile.updateMany({
    where: { userId: donorId },
    data: { level: progress.level },
  });

  const badgesToAward: BadgeCode[] = [];
  if (confirmedDonations >= BADGE_THRESHOLDS.FIRST_DONATION) {
    badgesToAward.push("FIRST_DONATION");
  }
  if (confirmedDonations >= BADGE_THRESHOLDS.REGULAR_DONOR) {
    badgesToAward.push("REGULAR_DONOR");
  }
  if (confirmedDonations >= BADGE_THRESHOLDS.LEVEL_3) {
    badgesToAward.push("LEVEL_3");
  }
  if (options?.awardVerifiedIfEligible) {
    badgesToAward.push("VERIFIED_DONOR");
  }

  await awardBadgesIfMissing(
    tx,
    donorId,
    badgesToAward,
    options?.notify ?? true
  );

  return progress;
}
