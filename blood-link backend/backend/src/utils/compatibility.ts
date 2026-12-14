import { BloodGroup } from "@prisma/client";

export const BLOOD_GROUPS = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

/**
 * Fixed red-cell blood-group compatibility table:
 * maps each recipient blood group to the donor blood groups it can safely receive from.
 */
export const RED_CELL_COMPATIBILITY: Record<
  BloodGroup,
  readonly BloodGroup[]
> = {
  AB_POS: [
    "AB_POS",
    "AB_NEG",
    "A_POS",
    "A_NEG",
    "B_POS",
    "B_NEG",
    "O_POS",
    "O_NEG",
  ],
  AB_NEG: ["AB_NEG", "A_NEG", "B_NEG", "O_NEG"],
  A_POS: ["A_POS", "A_NEG", "O_POS", "O_NEG"],
  A_NEG: ["A_NEG", "O_NEG"],
  B_POS: ["B_POS", "B_NEG", "O_POS", "O_NEG"],
  B_NEG: ["B_NEG", "O_NEG"],
  O_POS: ["O_POS", "O_NEG"],
  O_NEG: ["O_NEG"],
};

export function getCompatibleDonorGroups(
  recipientGroup: BloodGroup
): BloodGroup[] {
  const compatible = RED_CELL_COMPATIBILITY[recipientGroup];
  if (!compatible) {
    throw new Error(`Unknown blood group: ${String(recipientGroup)}`);
  }
  return [...compatible];
}
