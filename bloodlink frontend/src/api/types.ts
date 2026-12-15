export type ApiRole = "DONOR" | "RECIPIENT" | "ADMIN";

export type ApiBloodGroup =
  | "A_POS"
  | "A_NEG"
  | "B_POS"
  | "B_NEG"
  | "AB_POS"
  | "AB_NEG"
  | "O_POS"
  | "O_NEG";

export type ApiUrgency = "NORMAL" | "URGENT";
export type ApiRequestStatus = "OPEN" | "FULFILLED" | "CLOSED" | "EXPIRED";
export type ApiResponseStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "DONATION_CONFIRMED";
export type ApiReportStatus = "PENDING" | "VERIFIED" | "REJECTED";

export type ApiDonorProfile = {
  id: string;
  userId?: string;
  city: string;
  bloodGroup: ApiBloodGroup;
  lastDonationDate: string | null;
  isAvailable: boolean;
  isVerified: boolean;
  level: number;
  createdAt: string;
  updatedAt: string;
};

export type ApiUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: ApiRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  donorProfile?: ApiDonorProfile | null;
};

export type ApiBloodRequest = {
  id: string;
  recipientId?: string;
  city: string;
  hospital: string;
  bloodGroup: ApiBloodGroup;
  unitsNeeded: number;
  requiredAt: string;
  urgency: ApiUrgency;
  note: string | null;
  status: ApiRequestStatus;
  confirmedUnits: number;
  remainingUnits: number;
  createdAt: string;
  updatedAt?: string;
};

export type ApiDonorResponseItem = {
  id: string;
  donorId: string;
  donorName: string;
  bloodGroup: ApiBloodGroup | null;
  city: string | null;
  isVerified: boolean;
  status: ApiResponseStatus;
  respondedAt: string | null;
  createdAt: string;
  phone?: string;
};

export type ApiMatchedRequestItem = {
  responseId: string;
  responseStatus: ApiResponseStatus;
  respondedAt: string | null;
  request: ApiBloodRequest;
};

export type ApiDonationHistoryItem = {
  id: string;
  requestId: string;
  date: string;
  hospital: string;
  city: string;
  units: number;
  bloodGroup: ApiBloodGroup;
  review: {
    rating: number;
    comment: string | null;
    date: string;
  } | null;
};

export type ApiDonorBadge = {
  code: string;
  name: string;
  description: string | null;
  earnedAt: string;
};

export type ApiDonorProgress = {
  level: number;
  levelName: string;
  confirmedDonations: number;
  donationsForNextLevel: number | null;
  badges: ApiDonorBadge[];
};

export type ApiReport = {
  id: string;
  status: ApiReportStatus;
  statedBloodGroup: ApiBloodGroup;
  rejectionReason: string | null;
  createdAt: string;
  signedUrl?: string;
};

export type ApiNotification = {
  id: string;
  title: string;
  body: string;
  type: string;
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
};

export type ApiAdminDashboard = {
  donors: number;
  recipients: number;
  pendingReports: number;
  verifiedDonors: number;
  openRequests: number;
  fulfilledRequests: number;
};

export type ApiAdminReportListItem = {
  id: string;
  donorId: string;
  donorName: string;
  city: string | null;
  statedBloodGroup: ApiBloodGroup;
  status: ApiReportStatus;
  createdAt: string;
};

export type ApiAdminReportDetail = {
  id: string;
  donorId: string;
  mimeType: string | null;
  statedBloodGroup: ApiBloodGroup;
  ocrExtractedText: string | null;
  status: ApiReportStatus;
  rejectionReason: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  signedUrl: string;
  donor: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    donorProfile: {
      city: string;
      bloodGroup: ApiBloodGroup;
      lastDonationDate: string | null;
      isAvailable: boolean;
      isVerified: boolean;
    } | null;
  };
  reviewedBy: { id: string; name: string } | null;
};

export type ApiAdminUser = {
  id: string;
  name: string;
  role: ApiRole;
  city: string | null;
  isActive: boolean;
  createdAt: string;
};

export type ApiAdminRequestItem = ApiBloodRequest & {
  recipientName: string;
};
