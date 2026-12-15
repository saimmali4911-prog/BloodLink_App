import { apiRequest, apiUpload } from "./client";
import type {
  ApiAdminDashboard,
  ApiAdminReportDetail,
  ApiAdminReportListItem,
  ApiAdminRequestItem,
  ApiAdminUser,
  ApiBloodGroup,
  ApiBloodRequest,
  ApiDonationHistoryItem,
  ApiDonorProfile,
  ApiDonorProgress,
  ApiDonorResponseItem,
  ApiMatchedRequestItem,
  ApiNotification,
  ApiReport,
  ApiReportStatus,
  ApiRequestStatus,
  ApiRole,
  ApiUrgency,
  ApiUser,
} from "./types";

export const authApi = {
  register(payload: {
    name: string;
    phone: string;
    email?: string;
    password: string;
    role: "DONOR" | "RECIPIENT";
    city?: string;
    bloodGroup?: ApiBloodGroup;
  }) {
    return apiRequest<{ token: string; user: ApiUser }>("/auth/register", {
      method: "POST",
      body: payload,
      token: null,
    });
  },

  login(payload: { phone?: string; email?: string; password: string }) {
    return apiRequest<{ token: string; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: payload,
      token: null,
    });
  },

  me(tokenOverride?: string) {
    return apiRequest<{ user: ApiUser }>("/auth/me", {
      token: tokenOverride,
    });
  },
};

export const donorApi = {
  getProfile() {
    return apiRequest<{ profile: ApiDonorProfile }>("/donor/profile");
  },

  updateProfile(payload: {
    city?: string;
    bloodGroup?: ApiBloodGroup;
    lastDonationDate?: string | null;
  }) {
    return apiRequest<{ profile: ApiDonorProfile }>("/donor/profile", {
      method: "PUT",
      body: payload,
    });
  },

  updateAvailability(isAvailable: boolean) {
    return apiRequest<{ profile: ApiDonorProfile }>("/donor/availability", {
      method: "PATCH",
      body: { isAvailable },
    });
  },

  uploadReport(file: { uri: string; name: string; type: string }) {
    const formData = new FormData();
    formData.append("file", file as unknown as Blob);
    return apiUpload<{ report: ApiReport }>("/donor/report", formData);
  },

  getLatestReport() {
    return apiRequest<{
      isVerified: boolean;
      report: ApiReport | null;
      message?: string;
    }>("/donor/report");
  },

  getMatchedRequests(page = 1, limit = 20) {
    return apiRequest<{
      requests: ApiMatchedRequestItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/donor/requests?page=${page}&limit=${limit}`);
  },

  acceptRequest(requestId: string) {
    return apiRequest<{ response: { id: string; status: string } }>(
      `/donor/requests/${requestId}/accept`,
      { method: "POST" },
    );
  },

  declineRequest(requestId: string) {
    return apiRequest<{ response: { id: string; status: string } }>(
      `/donor/requests/${requestId}/decline`,
      { method: "POST" },
    );
  },

  getHistory(page = 1, limit = 20) {
    return apiRequest<{
      totalDonations: number;
      donations: ApiDonationHistoryItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/donor/history?page=${page}&limit=${limit}`);
  },

  getProgress() {
    return apiRequest<ApiDonorProgress>("/donor/progress");
  },
};

export const requestApi = {
  create(payload: {
    city: string;
    hospital: string;
    bloodGroup: ApiBloodGroup;
    unitsNeeded: number;
    requiredAt: string;
    urgency: ApiUrgency;
    note?: string | null;
  }) {
    return apiRequest<{ request: ApiBloodRequest; matchedCount: number }>(
      "/requests",
      {
        method: "POST",
        body: payload,
      },
    );
  },

  listMine(status?: ApiRequestStatus, page = 1, limit = 20) {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (status) query.set("status", status);
    return apiRequest<{
      requests: ApiBloodRequest[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/requests/mine?${query.toString()}`);
  },

  getById(id: string) {
    return apiRequest<{ request: ApiBloodRequest }>(`/requests/${id}`);
  },

  update(
    id: string,
    payload: {
      city?: string;
      hospital?: string;
      bloodGroup?: ApiBloodGroup;
      unitsNeeded?: number;
      requiredAt?: string;
      urgency?: ApiUrgency;
      note?: string | null;
    },
  ) {
    return apiRequest<{ request: ApiBloodRequest; newlyMatchedCount: number }>(
      `/requests/${id}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  getResponses(id: string) {
    return apiRequest<{ responses: ApiDonorResponseItem[] }>(
      `/requests/${id}/responses`,
    );
  },

  confirmDonation(requestId: string, responseId: string) {
    return apiRequest<{
      donation: { id: string; units: number; donatedAt: string };
      response: { id: string; status: string };
      confirmedUnits: number;
      remainingUnits: number;
    }>(`/requests/${requestId}/responses/${responseId}/confirm`, {
      method: "POST",
    });
  },

  fulfil(id: string) {
    return apiRequest<{ request: ApiBloodRequest }>(`/requests/${id}/fulfil`, {
      method: "PATCH",
    });
  },

  close(id: string) {
    return apiRequest<{ request: ApiBloodRequest }>(`/requests/${id}/close`, {
      method: "PATCH",
    });
  },
};

export const donationApi = {
  createReview(
    donationId: string,
    payload: { rating: number; comment?: string | null },
  ) {
    return apiRequest<{ review: { id: string; rating: number } }>(
      `/donations/${donationId}/reviews`,
      {
        method: "POST",
        body: payload,
      },
    );
  },
};

export const notificationApi = {
  list(page = 1, limit = 30) {
    return apiRequest<{
      unreadCount: number;
      notifications: ApiNotification[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/notifications?page=${page}&limit=${limit}`);
  },

  markRead(id: string) {
    return apiRequest<{ notification: ApiNotification }>(
      `/notifications/${id}/read`,
      { method: "PATCH" },
    );
  },

  markAllRead() {
    return apiRequest<{ updatedCount: number }>("/notifications/read-all", {
      method: "PATCH",
    });
  },
};

export const adminApi = {
  getDashboard() {
    return apiRequest<{ dashboard: ApiAdminDashboard }>("/admin/dashboard");
  },

  listReports(status: ApiReportStatus = "PENDING", page = 1, limit = 20) {
    return apiRequest<{
      reports: ApiAdminReportListItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/reports?status=${status}&page=${page}&limit=${limit}`);
  },

  getReportById(id: string) {
    return apiRequest<{ report: ApiAdminReportDetail }>(`/admin/reports/${id}`);
  },

  verifyReport(id: string) {
    return apiRequest<{ report: ApiReport }>(`/admin/reports/${id}/verify`, {
      method: "POST",
    });
  },

  rejectReport(id: string, reason: string) {
    return apiRequest<{ report: ApiReport }>(`/admin/reports/${id}/reject`, {
      method: "POST",
      body: { reason },
    });
  },

  listUsers(params?: { role?: ApiRole; search?: string; page?: number }) {
    const query = new URLSearchParams({
      page: String(params?.page ?? 1),
      limit: "20",
    });
    if (params?.role) query.set("role", params.role);
    if (params?.search) query.set("search", params.search);
    return apiRequest<{
      users: ApiAdminUser[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/users?${query.toString()}`);
  },

  suspendUser(id: string, reason: string) {
    return apiRequest<{ user: ApiAdminUser }>(`/admin/users/${id}/suspend`, {
      method: "PATCH",
      body: { reason },
    });
  },

  unsuspendUser(id: string) {
    return apiRequest<{ user: ApiAdminUser }>(`/admin/users/${id}/unsuspend`, {
      method: "PATCH",
    });
  },

  listRequests(status?: ApiRequestStatus, page = 1) {
    const query = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (status) query.set("status", status);
    return apiRequest<{
      requests: ApiAdminRequestItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/requests?${query.toString()}`);
  },
};
