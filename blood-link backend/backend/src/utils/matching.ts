import { BloodGroup, Prisma, ResponseStatus, Role } from "@prisma/client";
import { getCompatibleDonorGroups } from "./compatibility";
import { createNotification } from "./notifications";

export interface MatchableRequest {
  id: string;
  recipientId: string;
  city: string;
  bloodGroup: BloodGroup;
}

/**
 * Finds all eligible donors for an OPEN blood request and creates PENDING
 * DonorResponse rows only for newly matched donors (unique-safe).
 */
export async function matchDonorsForRequest(
  tx: Prisma.TransactionClient,
  request: MatchableRequest
): Promise<string[]> {
  const compatibleGroups = getCompatibleDonorGroups(request.bloodGroup);

  const matchingProfiles = await tx.donorProfile.findMany({
    where: {
      isVerified: true,
      isAvailable: true,
      city: { equals: request.city, mode: "insensitive" },
      bloodGroup: { in: compatibleGroups },
      userId: { not: request.recipientId },
      user: {
        isActive: true,
        role: Role.DONOR,
      },
    },
    select: {
      userId: true,
    },
  });

  const matchedDonorIds = matchingProfiles.map((profile) => profile.userId);
  if (matchedDonorIds.length === 0) {
    return [];
  }

  const existingResponses = await tx.donorResponse.findMany({
    where: {
      requestId: request.id,
      donorId: { in: matchedDonorIds },
    },
    select: { donorId: true },
  });

  const existingDonorIds = new Set(existingResponses.map((r) => r.donorId));
  const newDonorIds = matchedDonorIds.filter(
    (donorId) => !existingDonorIds.has(donorId)
  );

  if (newDonorIds.length > 0) {
    await tx.donorResponse.createMany({
      data: newDonorIds.map((donorId) => ({
        requestId: request.id,
        donorId,
        status: ResponseStatus.PENDING,
      })),
      skipDuplicates: true,
    });

    for (const donorId of newDonorIds) {
      await createNotification(
        tx,
        donorId,
        "New blood request match",
        `A blood request in ${request.city} needs ${request.bloodGroup.replace("_", " ")} blood.`,
        "REQUEST_MATCHED",
        request.id
      );
    }
  }

  return newDonorIds;
}
