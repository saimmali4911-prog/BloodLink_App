import type { BloodGroup } from "@/features/auth/types";

export type Urgency = "normal" | "urgent";
export type RequestStatus = "open" | "fulfilled";
export type DonorStatus = "accepted" | "confirmed" | "declined";

export type BloodRequest = {
  id: string;
  bloodGroup: BloodGroup;
  hospital: string;
  city: string;
  units: number;
  urgency: Urgency;
  requiredAt: string;
  status: RequestStatus;
  confirmedUnits: number;
  acceptedDonors: number;
  pendingDonors: number;
};

export type DonorResponse = {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  status: DonorStatus;
  /** International format without "+", e.g. 923001234567. Only exposed after accept. */
  phone: string;
};
