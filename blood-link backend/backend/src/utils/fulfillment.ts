export interface DonationUnitRow {
  units: number;
}

export interface RequestWithDonations {
  unitsNeeded: number;
  donations: DonationUnitRow[];
}

export function withFulfillmentCounts<T extends RequestWithDonations>(
  request: T
): Omit<T, "donations"> & { confirmedUnits: number; remainingUnits: number } {
  const { donations, ...rest } = request;
  const confirmedUnits = donations.reduce((sum, d) => sum + d.units, 0);
  const remainingUnits = Math.max(0, request.unitsNeeded - confirmedUnits);

  return {
    ...rest,
    confirmedUnits,
    remainingUnits,
  };
}
