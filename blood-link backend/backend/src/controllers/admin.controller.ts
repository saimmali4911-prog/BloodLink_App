import { Request, Response } from "express";
import { Prisma, ReportStatus, RequestStatus, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { getReportSignedUrl } from "../utils/storage";
import { withFulfillmentCounts } from "../utils/fulfillment";
import { createNotification } from "../utils/notifications";
import { awardBadgeIfMissing } from "../utils/recognition";

const paginationSchema = z.object({
  page: z.coerce
    .number({ message: "page must be a positive integer" })
    .int("page must be an integer")
    .min(1, "page must be at least 1")
    .default(1),
  limit: z.coerce
    .number({ message: "limit must be a positive integer" })
    .int("limit must be an integer")
    .min(1, "limit must be at least 1")
    .max(100, "limit must be at most 100")
    .default(20),
});

const listReportsQuerySchema = paginationSchema.extend({
  status: z
    .enum(["PENDING", "VERIFIED", "REJECTED"], {
      message: "status must be PENDING, VERIFIED, or REJECTED",
    })
    .default("PENDING"),
});

const reportIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Report ID is required"),
});

const rejectReportBodySchema = z.object({
  reason: z
    .string({ message: "Rejection reason is required" })
    .trim()
    .min(5, "Rejection reason must be at least 5 characters"),
});

interface ReviewDecisionInput {
  reportId: string;
  adminId: string;
  targetStatus: "VERIFIED" | "REJECTED";
  rejectionReason?: string;
}

async function reviewPendingReport({
  reportId,
  adminId,
  targetStatus,
  rejectionReason,
}: ReviewDecisionInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.report.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        donorId: true,
        status: true,
        statedBloodGroup: true,
      },
    });

    if (!existing) {
      throw new AppError("Report not found", 404);
    }

    if (existing.status !== ReportStatus.PENDING) {
      throw new AppError("Only reports with status PENDING can be reviewed", 400);
    }

    const now = new Date();
    const updatedCount = await tx.report.updateMany({
      where: {
        id: reportId,
        status: ReportStatus.PENDING,
      },
      data: {
        status: targetStatus as ReportStatus,
        rejectionReason: targetStatus === "REJECTED" ? rejectionReason! : null,
        reviewedById: adminId,
        reviewedAt: now,
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError("Only reports with status PENDING can be reviewed", 400);
    }

    const report = await tx.report.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        donorId: true,
        statedBloodGroup: true,
        status: true,
        rejectionReason: true,
        reviewedById: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.donorProfile.update({
      where: { userId: existing.donorId },
      data: {
        isVerified: targetStatus === "VERIFIED",
      },
    });

    if (targetStatus === "VERIFIED") {
      await awardBadgeIfMissing(tx, existing.donorId, "VERIFIED_DONOR");
      await createNotification(
        tx,
        existing.donorId,
        "Blood report verified",
        "Your blood group report has been verified by an administrator.",
        "REPORT_VERIFIED",
        reportId
      );
    } else {
      await createNotification(
        tx,
        existing.donorId,
        "Blood report rejected",
        `Your blood group report was rejected: ${rejectionReason!}`,
        "REPORT_REJECTED",
        reportId
      );
    }

    const action =
      targetStatus === "VERIFIED" ? "REPORT_VERIFIED" : "REPORT_REJECTED";

    const details: Prisma.InputJsonObject =
      targetStatus === "REJECTED"
        ? { donorId: existing.donorId, reason: rejectionReason! }
        : { donorId: existing.donorId };

    const auditLog = await tx.auditLog.create({
      data: {
        actorId: adminId,
        action,
        entityType: "Report",
        entityId: reportId,
        details,
      },
      select: {
        id: true,
        actorId: true,
        action: true,
        entityType: true,
        entityId: true,
        details: true,
        createdAt: true,
      },
    });

    return { report, auditLog };
  });
}

export const listReports = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { status, page, limit } = listReportsQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;

    const where = { status: status as ReportStatus };

    const [total, rows] = await prisma.$transaction([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          donorId: true,
          statedBloodGroup: true,
          status: true,
          createdAt: true,
          donor: {
            select: {
              name: true,
              donorProfile: {
                select: {
                  city: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const reports = rows.map((row) => ({
      id: row.id,
      donorId: row.donorId,
      donorName: row.donor.name,
      city: row.donor.donorProfile?.city ?? null,
      statedBloodGroup: row.statedBloodGroup,
      status: row.status,
      createdAt: row.createdAt,
    }));

    res.status(200).json({
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

export const getReportById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = reportIdParamsSchema.parse(req.params);

    const report = await prisma.report.findUnique({
      where: { id },
      select: {
        id: true,
        donorId: true,
        filePath: true,
        mimeType: true,
        statedBloodGroup: true,
        ocrExtractedText: true,
        status: true,
        rejectionReason: true,
        reviewedById: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
        donor: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            donorProfile: {
              select: {
                city: true,
                bloodGroup: true,
                lastDonationDate: true,
                isAvailable: true,
                isVerified: true,
              },
            },
          },
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!report) {
      throw new AppError("Report not found", 404);
    }

    const signedUrl = await getReportSignedUrl(report.filePath, 300);
    const { filePath: _filePath, ...safeReport } = report;

    res.status(200).json({
      report: {
        ...safeReport,
        signedUrl,
      },
    });
  }
);

export const verifyReport = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = reportIdParamsSchema.parse(req.params);

    const result = await reviewPendingReport({
      reportId: id,
      adminId: req.user!.id,
      targetStatus: "VERIFIED",
    });

    res.status(200).json(result);
  }
);

export const rejectReport = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = reportIdParamsSchema.parse(req.params);
    const { reason } = rejectReportBodySchema.parse(req.body ?? {});

    const result = await reviewPendingReport({
      reportId: id,
      adminId: req.user!.id,
      targetStatus: "REJECTED",
      rejectionReason: reason,
    });

    res.status(200).json(result);
  }
);

export const listAuditLogs = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = paginationSchema.parse(req.query);
    const skip = (page - 1) * limit;

    const [total, rows] = await prisma.$transaction([
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          actorId: true,
          action: true,
          entityType: true,
          entityId: true,
          details: true,
          createdAt: true,
          actor: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    const auditLogs = rows.map((row) => ({
      id: row.id,
      actorId: row.actorId,
      adminName: row.actor?.name ?? null,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      details: row.details,
      createdAt: row.createdAt,
    }));

    res.status(200).json({
      auditLogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

const listUsersQuerySchema = paginationSchema.extend({
  role: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z
      .enum(["DONOR", "RECIPIENT", "ADMIN"], {
        message: "role must be DONOR, RECIPIENT, or ADMIN",
      })
      .optional()
  ),
  search: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().trim().optional()
  ),
});

const userIdParamsSchema = z.object({
  id: z.string().trim().min(1, "User ID is required"),
});

const suspendUserBodySchema = z.object({
  reason: z
    .string({ message: "Suspension reason is required" })
    .trim()
    .min(5, "Suspension reason must be at least 5 characters"),
});

const listAdminRequestsQuerySchema = paginationSchema.extend({
  status: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z
      .enum(["OPEN", "FULFILLED", "CLOSED", "EXPIRED"], {
        message: "status must be OPEN, FULFILLED, CLOSED, or EXPIRED",
      })
      .optional()
  ),
});

async function updateUserSuspension(
  targetUserId: string,
  adminId: string,
  suspend: boolean,
  reason?: string
) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
      },
    });

    if (!target) {
      throw new AppError("User not found", 404);
    }

    if (suspend) {
      if (target.id === adminId) {
        throw new AppError("You cannot suspend your own account", 400);
      }
      if (target.role === Role.ADMIN) {
        throw new AppError("Cannot suspend an ADMIN account", 400);
      }
      if (!target.isActive) {
        throw new AppError("User account is already suspended", 400);
      }
    } else if (target.isActive) {
      throw new AppError("User account is already active", 400);
    }

    const user = await tx.user.update({
      where: { id: targetUserId },
      data: { isActive: !suspend },
      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const auditLog = await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: suspend ? "USER_SUSPENDED" : "USER_UNSUSPENDED",
        entityType: "User",
        entityId: targetUserId,
        details: suspend ? { reason: reason! } : {},
      },
      select: {
        id: true,
        actorId: true,
        action: true,
        entityType: true,
        entityId: true,
        details: true,
        createdAt: true,
      },
    });

    return { user, auditLog };
  });
}

export const getDashboard = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const [
      donors,
      recipients,
      pendingReports,
      verifiedDonors,
      openRequests,
      fulfilledRequests,
    ] = await Promise.all([
      prisma.user.count({ where: { role: Role.DONOR } }),
      prisma.user.count({ where: { role: Role.RECIPIENT } }),
      prisma.report.count({ where: { status: ReportStatus.PENDING } }),
      prisma.donorProfile.count({ where: { isVerified: true } }),
      prisma.bloodRequest.count({ where: { status: RequestStatus.OPEN } }),
      prisma.bloodRequest.count({ where: { status: RequestStatus.FULFILLED } }),
    ]);

    res.status(200).json({
      dashboard: {
        donors,
        recipients,
        pendingReports,
        verifiedDonors,
        openRequests,
        fulfilledRequests,
      },
    });
  }
);

export const listUsers = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { role, search, page, limit } = listUsersQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(role ? { role: role as Role } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              {
                donorProfile: {
                  city: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          donorProfile: {
            select: {
              city: true,
            },
          },
        },
      }),
    ]);

    const users = rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      city: row.donorProfile?.city ?? null,
      isActive: row.isActive,
      createdAt: row.createdAt,
    }));

    res.status(200).json({
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

export const suspendUser = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = userIdParamsSchema.parse(req.params);
    const { reason } = suspendUserBodySchema.parse(req.body ?? {});

    const result = await updateUserSuspension(id, req.user!.id, true, reason);
    res.status(200).json(result);
  }
);

export const unsuspendUser = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = userIdParamsSchema.parse(req.params);

    const result = await updateUserSuspension(id, req.user!.id, false);
    res.status(200).json(result);
  }
);

export const listAdminRequests = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { status, page, limit } = listAdminRequestsQuerySchema.parse(
      req.query
    );
    const skip = (page - 1) * limit;

    const where: Prisma.BloodRequestWhereInput = status
      ? { status: status as RequestStatus }
      : {};

    const [total, rows] = await prisma.$transaction([
      prisma.bloodRequest.count({ where }),
      prisma.bloodRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          city: true,
          hospital: true,
          bloodGroup: true,
          unitsNeeded: true,
          status: true,
          urgency: true,
          requiredAt: true,
          createdAt: true,
          recipient: {
            select: {
              name: true,
            },
          },
          donations: {
            select: {
              units: true,
            },
          },
        },
      }),
    ]);

    const requests = rows.map((row) => {
      const { recipient, ...rest } = row;
      return {
        recipientName: recipient.name,
        ...withFulfillmentCounts(rest),
      };
    });

    res.status(200).json({
      requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);
