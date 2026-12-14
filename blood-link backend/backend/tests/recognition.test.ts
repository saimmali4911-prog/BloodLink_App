import { describe, expect, it } from "vitest";
import { computeDonorLevelProgress } from "../src/utils/recognition";

describe("Donor recognition level thresholds", () => {
  it("assigns Level 1 for 0 to 2 confirmed donations", () => {
    expect(computeDonorLevelProgress(0)).toEqual({
      level: 1,
      levelName: "New donor",
      confirmedDonations: 0,
      donationsForNextLevel: 3,
    });
    expect(computeDonorLevelProgress(2)).toEqual({
      level: 1,
      levelName: "New donor",
      confirmedDonations: 2,
      donationsForNextLevel: 1,
    });
  });

  it('assigns Level 2 "Regular donor" for 3 to 4 confirmed donations', () => {
    expect(computeDonorLevelProgress(3)).toEqual({
      level: 2,
      levelName: "Regular donor",
      confirmedDonations: 3,
      donationsForNextLevel: 2,
    });
    expect(computeDonorLevelProgress(4)).toEqual({
      level: 2,
      levelName: "Regular donor",
      confirmedDonations: 4,
      donationsForNextLevel: 1,
    });
  });

  it("assigns Level 3 for 5 or more confirmed donations", () => {
    expect(computeDonorLevelProgress(5)).toEqual({
      level: 3,
      levelName: "Level 3 donor",
      confirmedDonations: 5,
      donationsForNextLevel: 0,
    });
    expect(computeDonorLevelProgress(12)).toEqual({
      level: 3,
      levelName: "Level 3 donor",
      confirmedDonations: 12,
      donationsForNextLevel: 0,
    });
  });
});
