export const ROLES = ["donor", "recipient"] as const;
export type Role = (typeof ROLES)[number];

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type RegisterForm = {
  role: Role;
  fullName: string;
  phone: string;
  city: string;
  bloodGroup: BloodGroup | null;
  password: string;
  shareConsent: boolean;
};

export type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;
