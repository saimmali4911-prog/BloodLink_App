import { Request, Response } from "express";
import {
  BloodGroup,
  ReportStatus,
  RequestStatus,
  ResponseStatus,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { withFulfillmentCounts } from "../utils/fulfillment";
import { createNotification } from "../utils/notifications";
import { computeDonorLevelProgress } from "../utils/recognition";
import {
  deleteReportFile,
  getReportSignedUrl,
  uploadReportFile,
} from "../utils/storage";

const BLOOD_GROUPS = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

const lastDonationDateSchema = z.preprocess(
  (val) => (val === "" ? null : val),
  z
    .union([
      z.null(),
      z
        .string()
        .trim()
        .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid lastDonationDate")
        .transform((v) => new Date(v))
        .refine(
          (d) => d.getTime() <= Date.now(),
          "lastDonationDate cannot be in the future"
        ),
    ])
    .optional()
);

const updateProfileSchema = z
  .object({
    city: z.string().trim().min(1, "City cannot be empty").optional(),
    bloodGroup: z
      .enum(BLOOD_GROUPS, {
        message:
          "bloodGroup must be one of A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG",
      })
      .optional(),
    lastDonationDate: lastDonationDateSchema,
  })
  .refine(
    (data) =>
      data.city !== undefined ||
      data.bloodGroup !== undefined ||
      data.lastDonationDate !== undefined,
    {
      message:
        "Provide at least one field to update: city, bloodGroup, or lastDonationDate",
    }
  );

const availabilitySchema = z.object({
  isAvailable: z.boolean({
    message: "isAvailable must be a boolean",
  }),
});

export const getProfile = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const profile = await prisma.donorProfile.findUnique({
      where: { userId: req.user!.id },
      select: {
        id: true,
        userId: true,
        city: true,
        bloodGroup: true,
        lastDonationDate: true,
        isAvailable: true,
        isVerified: true,
        level: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!profile) {
      throw new AppError("Donor profile not found", 404);
    }

    res.status(200).json({ profile });
  }
);

export const updateProfile = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const data = updateProfileSchema.parse(req.body ?? {});

    const existing = await prisma.donorProfile.findUnique({
      where: { userId: req.user!.id },
      select: { id: true, bloodGroup: true },
    });

    if (!existing) {
      throw new AppError("Donor profile not found", 404);
    }

    const bloodGroupChanged =
      data.bloodGroup !== undefined &&
      data.bloodGroup !== existing.bloodGroup;

    const profile = await prisma.donorProfile.update({
      where: { userId: req.user!.id },
      data: {
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.bloodGroup !== undefined
          ? { bloodGroup: data.bloodGroup as BloodGroup }
          : {}),
        ...(data.lastDonationDate !== undefined
          ? { lastDonationDate: data.lastDonationDate }
          : {}),
        ...(bloodGroupChanged ? { isVerified: false } : {}),
      },
      select: {
        id: true,
        userId: true,
        city: true,
        bloodGroup: true,
        lastDonationDate: true,
        isAvailable: true,
        isVerified: true,
        level: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(200).json({ profile });
  }
);

export const updateAvailability = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const data = availabilitySchema.parse(req.body ?? {});

    const existing = await prisma.donorProfile.findUnique({
      where: { userId: req.user!.id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError("Donor profile not found", 404);
    }

    const profile = await prisma.donorProfile.update({
      where: { userId: req.user!.id },
      data: { isAvailable: data.isAvailable },
      select: {
        id: true,
        userId: true,
        city: true,
        bloodGroup: true,
        lastDonationDate: true,
        isAvailable: true,
        isVerified: true,
        level: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(200).json({ profile });
  }
);

export const uploadReport = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError(
        'No file uploaded. Attach a PDF, JPG, or PNG in form field "file"',
        400
      );
    }

    const donorId = req.user!.id;

    const profile = await prisma.donorProfile.findUnique({
      where: { userId: donorId },
      select: { id: true, bloodGroup: true },
    });

    if (!profile) {
      throw new AppError("Donor profile not found", 404);
    }

    const pendingReport = await prisma.report.findFirst({
      where: {
        donorId,
        status: ReportStatus.PENDING,
      },
      select: { id: true },
    });

    if (pendingReport) {
      throw new AppError(
        "You already have a pending blood report under review",
        409
      );
    }

    const filePath = await uploadReportFile(donorId, req.file);

    try {
      const [report] = await prisma.$transaction([
        prisma.report.create({
          data: {
            donorId,
            filePath,
            mimeType: req.file.mimetype,
            statedBloodGroup: profile.bloodGroup,
            status: ReportStatus.PENDING,
          },
          select: {
            id: true,
            status: true,
            statedBloodGroup: true,
            mimeType: true,
            rejectionReason: true,
            createdAt: true,
          },
        }),
        prisma.donorProfile.update({
          where: { userId: donorId },
          data: { isVerified: false },
        }),
      ]);

      res.status(201).json({ report });
    } catch (err) {
      await deleteReportFile(filePath).catch(() => {});
      throw err;
    }
  }
);

export const getLatestReport = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const [profile, report] = await Promise.all([
      prisma.donorProfile.findUnique({
        where: { userId: req.user!.id },
        select: { isVerified: true },
      }),
      prisma.report.findFirst({
        where: { donorId: req.user!.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          filePath: true,
          status: true,
          statedBloodGroup: true,
          rejectionReason: true,
          createdAt: true,
        },
      }),
    ]);

    const isVerified = profile?.isVerified ?? false;

    if (!report) {
      res.status(200).json({
        isVerified,
        report: null,
        message: "No blood report uploaded yet",
      });
      return;
    }

    const signedUrl = await getReportSignedUrl(report.filePath, 300);

    res.status(200).json({
      isVerified,
      report: {
        id: report.id,
        status: report.status,
        statedBloodGroup: report.statedBloodGroup,
        rejectionReason: report.rejectionReason,
        createdAt: report.createdAt,
        signedUrl,
      },
    });
  }
);

const donorRequestsQuerySchema = z.object({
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

const donorRequestIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Request ID is required"),
});

async function respondToBloodRequest(
  requestId: string,
  donorId: string,
  targetStatus: "ACCEPTED" | "REJECTED"
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.donorResponse.findUnique({
      where: {
        requestId_donorId: {
          requestId,
          donorId,
        },
      },
      select: {
        id: true,
        status: true,
        request: {
          select: {
            id: true,
            status: true,
            recipientId: true,
          },
        },
      },
    });

    if (!existing) {
      throw new AppError("Blood request response not found", 404);
    }

    if (existing.request.status !== RequestStatus.OPEN) {
      throw new AppError("Only OPEN requests can be responded to", 400);
    }

    if (existing.status !== ResponseStatus.PENDING) {
      throw new AppError(
        "Only a PENDING response can be accepted or declined",
        400
      );
    }

    const now = new Date();
    const updatedCount = await tx.donorResponse.updateMany({
      where: {
        id: existing.id,
        status: ResponseStatus.PENDING,
      },
      data: {
        status: targetStatus as ResponseStatus,
        respondedAt: now,
      },
    });

    if (updatedCount.count === 0) {
      throw new AppError(
        "Only a PENDING response can be accepted or declined",
        400
      );
    }

    const response = await tx.donorResponse.findUnique({
      where: { id: existing.id },
      select: {
        id: true,
        requestId: true,
        donorId: true,
        status: true,
        respondedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (targetStatus === "ACCEPTED") {
      await createNotification(
        tx,
        existing.request.recipientId,
        "Donor accepted your request",
        "A matched donor accepted your blood request.",
        "RESPONSE_ACCEPTED",
        requestId
      );
    } else {
      await createNotification(
        tx,
        existing.request.recipientId,
        "Donor declined your request",
        "A matched donor declined your blood request.",
        "RESPONSE_DECLINED",
        requestId
      );
    }

    return response;
  });
}

export const getMatchedRequests = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = donorRequestsQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;

    const where = {
      donorId: req.user!.id,
      request: {
        status: RequestStatus.OPEN,
      },
    };

    const [total, rows] = await prisma.$transaction([
      prisma.donorResponse.count({ where }),
      prisma.donorResponse.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          status: true,
          respondedAt: true,
          createdAt: true,
          request: {
            select: {
              id: true,
              city: true,
              hospital: true,
              bloodGroup: true,
              unitsNeeded: true,
              requiredAt: true,
              urgency: true,
              note: true,
              status: true,
              createdAt: true,
              donations: {
                select: {
                  units: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const requests = rows.map((row) => ({
      responseId: row.id,
      responseStatus: row.status,
      respondedAt: row.respondedAt,
      request: withFulfillmentCounts(row.request),
    }));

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

export const getDonationHistory = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = donorRequestsQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;

    const where = { donorId: req.user!.id };

    const [total, rows] = await prisma.$transaction([
      prisma.donation.count({ where }),
      prisma.donation.findMany({
        where,
        orderBy: [{ donatedAt: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
        select: {
          id: true,
          units: true,
          donatedAt: true,
          request: {
            select: {
              id: true,
              hospital: true,
              city: true,
              bloodGroup: true,
            },
          },
          reviews: {
            where: {
              revieweeId: req.user!.id,
            },
            select: {
              rating: true,
              comment: true,
              createdAt: true,
            },
          },
        },
      }),
    ]);

    const donations = rows.map((row) => {
      const recipientReview = row.reviews[0] ?? null;
      return {
        id: row.id,
        requestId: row.request.id,
        date: row.donatedAt,
        hospital: row.request.hospital,
        city: row.request.city,
        units: row.units,
        bloodGroup: row.request.bloodGroup,
        review: recipientReview
          ? {
              rating: recipientReview.rating,
              comment: recipientReview.comment,
              date: recipientReview.createdAt,
            }
          : null,
      };
    });

    res.status(200).json({
      totalDonations: total,
      donations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export const getMyReviews = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = donorRequestsQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;
    const donorId = req.user!.id;

    const where = { revieweeId: donorId };

    const [total, aggregate, rows] = await prisma.$transaction([
      prisma.review.count({ where }),
      prisma.review.aggregate({
        where,
        _avg: { rating: true },
      }),
      prisma.review.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          donationId: true,
          rating: true,
          comment: true,
          createdAt: true,
          reviewer: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

    const averageRating =
      aggregate._avg.rating !== null
        ? Number(aggregate._avg.rating.toFixed(2))
        : 0;

    const reviews = rows.map((row) => ({
      id: row.id,
      donationId: row.donationId,
      rating: row.rating,
      comment: row.comment,
      date: row.createdAt,
      reviewerFirstName: getFirstName(row.reviewer.name),
    }));

    res.status(200).json({
      averageRating,
      totalReviews: total,
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

export const getDonorProgress = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const donorId = req.user!.id;

    const [profile, confirmedDonations, badges] = await Promise.all([
      prisma.donorProfile.findUnique({
        where: { userId: donorId },
        select: { id: true, level: true },
      }),
      prisma.donation.count({
        where: { donorId },
      }),
      prisma.badge.findMany({
        where: { userId: donorId },
        orderBy: { awardedAt: "asc" },
        select: {
          code: true,
          name: true,
          description: true,
          awardedAt: true,
        },
      }),
    ]);

    if (!profile) {
      throw new AppError("Donor profile not found", 404);
    }

    const progress = computeDonorLevelProgress(confirmedDonations);

    res.status(200).json({
      level: progress.level,
      levelName: progress.levelName,
      confirmedDonations: progress.confirmedDonations,
      donationsForNextLevel: progress.donationsForNextLevel,
      badges: badges.map((badge) => ({
        code: badge.code,
        name: badge.name,
        description: badge.description,
        earnedAt: badge.awardedAt,
      })),
    });
  }
);

export const acceptMatchedRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = donorRequestIdParamsSchema.parse(req.params);
    const response = await respondToBloodRequest(
      id,
      req.user!.id,
      "ACCEPTED"
    );

    res.status(200).json({ response });
  }
);

export const declineMatchedRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = donorRequestIdParamsSchema.parse(req.params);
    const response = await respondToBloodRequest(
      id,
      req.user!.id,
      "REJECTED"
    );

    res.status(200).json({ response });
  }
);
