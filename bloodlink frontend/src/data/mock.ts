import type { BloodRequest, DonorResponse } from "@/types/domain";

export const CURRENT_USER = {
  name: "Sana Malik",
  phone: "0300 1234567",
  city: "Lahore",
} as const;

export const REQUESTS: readonly BloodRequest[] = [
  {
    id: "r1",
    bloodGroup: "B+",
    hospital: "City Care Hospital",
    city: "Lahore",
    units: 2,
    urgency: "urgent",
    requiredAt: "Today, 6:00 PM",
    status: "open",
    confirmedUnits: 1,
    acceptedDonors: 3,
    pendingDonors: 5,
  },
  {
    id: "r2",
    bloodGroup: "A+",
    hospital: "Services Hospital",
    city: "Lahore",
    units: 1,
    urgency: "normal",
    requiredAt: "28 Nov 2026",
    status: "fulfilled",
    confirmedUnits: 1,
    acceptedDonors: 1,
    pendingDonors: 0,
  },
];

export const DONOR_RESPONSES: Readonly<Record<string, readonly DonorResponse[]>> =
  {
    r1: [
      {
        id: "d1",
        name: "Ahmed Raza",
        bloodGroup: "O+",
        status: "accepted",
        phone: "923001234567",
      },
      {
        id: "d2",
        name: "Bilal Ahmad",
        bloodGroup: "B+",
        status: "confirmed",
        phone: "923011234567",
      },
      {
        id: "d3",
        name: "Usman Tariq",
        bloodGroup: "O-",
        status: "declined",
        phone: "923021234567",
      },
    ],
    r2: [
      {
        id: "d4",
        name: "Hamza Khan",
        bloodGroup: "A+",
        status: "confirmed",
        phone: "923031234567",
      },
    ],
  };
