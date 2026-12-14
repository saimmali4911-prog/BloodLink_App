import { describe, expect, it } from "vitest";
import { BloodGroup } from "@prisma/client";
import {
  getCompatibleDonorGroups,
  RED_CELL_COMPATIBILITY,
} from "../src/utils/compatibility";

describe("Red-cell blood group compatibility table", () => {
  const expected: Record<BloodGroup, BloodGroup[]> = {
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

  it("covers all 8 blood groups", () => {
    expect(Object.keys(RED_CELL_COMPATIBILITY).sort()).toEqual(
      Object.keys(expected).sort()
    );
  });

  it.each(Object.entries(expected))(
    "returns exact compatible donor groups for %s",
    (recipient, expectedDonors) => {
      const actual = getCompatibleDonorGroups(recipient as BloodGroup);
      expect(actual).toHaveLength(expectedDonors.length);
      expect(new Set(actual)).toEqual(new Set(expectedDonors));
    }
  );

  it("returns a fresh copy so callers cannot mutate the fixed table", () => {
    const result = getCompatibleDonorGroups("O_NEG");
    result.push("AB_POS");
    expect(getCompatibleDonorGroups("O_NEG")).toEqual(["O_NEG"]);
  });
});
