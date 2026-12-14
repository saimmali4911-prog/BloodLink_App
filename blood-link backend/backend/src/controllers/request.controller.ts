import { Request, Response } from "express";
import { BloodGroup, RequestStatus, ResponseStatus, Urgency } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { BLOOD_GROUPS } from "../utils/compatibility";
import { withFulfillmentCounts } from "../utils/fulfillment";
import { matchDonorsForRequest } from "../utils/matching";
import { createNotification } from "../utils/notifications";
import { syncDonorRecognition } from "../utils/recognition";

const requiredAtSchema = z
  .string({ message: "requiredAt is required" })
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid requiredAt date/time")
  .transform((v) => new Date(v))
  .refine(
    (d) => d.getTime() > Date.now(),
    "requiredAt must be in the future"
  );

const optionalNoteSchema = z.preprocess(
  (v) => (v === "" ? null : v),
  z
    .string()
    .trim()
    .max(500, "Note must be at most 500 characters")
    .nullable()
    .optional()
);

const createRequestSchema = z.object({
  city: z.string({ message: "City is required" }).trim().min(1, "City is required"),
  hospital: z
    .string({ message: "Hospital is required" })
    .trim()
    .min(1, "Hospital is required"),
  bloodGroup: z.enum(BLOOD_GROUPS, {
    message:
      "bloodGroup must be one of A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG",
  }),
  unitsNeeded: z
    .number({ message: "unitsNeeded must be a number between 1 and 10" })
    .int("unitsNeeded must be an integer")
    .min(1, "unitsNeeded must be at least 1")
    .max(10, "unitsNeeded cannot exceed 10"),
  requiredAt: requiredAtSchema,
  urgency: z
    .enum(["NORMAL", "URGENT"], {
      message: "urgency must be NORMAL or URGENT",
    })
    .default("NORMAL"),
  note: optionalNoteSchema,
});

const updateRequestSchema = z
  .object({
    city: z.string().trim().min(1, "City cannot be empty").optional(),
    hospital: z.string().trim().min(1, "Hospital cannot be empty").optional(),
    bloodGroup: z
      .enum(BLOOD_GROUPS, {
        message:
          "bloodGroup must be one of A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG",
      })
      .optional(),
    unitsNeeded: z
      .number({ message: "unitsNeeded must be a number between 1 and 10" })
      .int("unitsNeeded must be an integer")
      .min(1, "unitsNeeded must be at least 1")
      .max(10, "unitsNeeded cannot exceed 10")
      .optional(),
    requiredAt: requiredAtSchema.optional(),
    urgency: z
      .enum(["NORMAL", "URGENT"], {
        message: "urgency must be NORMAL or URGENT",
      })
      .optional(),
    note: optionalNoteSchema,
  })
  .refine(
    (data) =>
      data.city !== undefined ||
      data.hospital !== undefined ||
      data.bloodGroup !== undefined ||
      data.unitsNeeded !== undefined ||
      data.requiredAt !== undefined ||
      data.urgency !== undefined ||
      data.note !== undefined,
    {
      message: "Provide at least one field to update",
    }
  );

const listMineQuerySchema = z.object({
  status: z
    .enum(["OPEN", "FULFILLED", "CLOSED", "EXPIRED"], {
      message: "status must be OPEN, FULFILLED, CLOSED, or EXPIRED",
    })
    .optional(),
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

const requestIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Request ID is required"),
});

const confirmDonationParamsSchema = z.object({
  id: z.string().trim().min(1, "Request ID is required"),
  responseId: z.string().trim().min(1, "Response ID is required"),
});

const requestSelect = {
  id: true,
  recipientId: true,
  city: true,
  hospital: true,
  bloodGroup: true,
  unitsNeeded: true,
  requiredAt: true,
  urgency: true,
  note: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  donations: {
    select: {
      units: true,
    },
  },
} as const;

async function findOwnedRequestOr404(id: string, recipientId: string) {
  const existing = await prisma.bloodRequest.findUnique({
    where: { id },
    select: requestSelect,
  });

  if (!existing || existing.recipientId !== recipientId) {
    throw new AppError("Blood request not found", 404);
  }

  return existing;
}

export const createRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const data = createRequestSchema.parse(req.body ?? {});

    const { request, matchedCount } = await prisma.$transaction(async (tx) => {
      const created = await tx.bloodRequest.create({
        data: {
          recipientId: req.user!.id,
          city: data.city,
          hospital: data.hospital,
          bloodGroup: data.bloodGroup as BloodGroup,
          unitsNeeded: data.unitsNeeded,
          requiredAt: data.requiredAt,
          urgency: data.urgency as Urgency,
          note: data.note ?? null,
          status: RequestStatus.OPEN,
        },
        select: requestSelect,
      });

      const newDonorIds = await matchDonorsForRequest(tx, created);
      return {
        request: withFulfillmentCounts(created),
        matchedCount: newDonorIds.length,
      };
    });

    res.status(201).json({ request, matchedCount });
  }
);

export const listMyRequests = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { status, page, limit } = listMineQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;

    const where = {
      recipientId: req.user!.id,
      ...(status ? { status: status as RequestStatus } : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.bloodRequest.count({ where }),
      prisma.bloodRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: requestSelect,
      }),
    ]);

    const requests = rows.map(withFulfillmentCounts);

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

export const getRequestById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = requestIdParamsSchema.parse(req.params);
    const request = await findOwnedRequestOr404(id, req.user!.id);

    res.status(200).json({ request: withFulfillmentCounts(request) });
  }
);

export const updateRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = requestIdParamsSchema.parse(req.params);
    const data = updateRequestSchema.parse(req.body ?? {});

    const { request, newlyMatchedCount } = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.bloodRequest.findUnique({
          where: { id },
          select: requestSelect,
        });

        if (!existing || existing.recipientId !== req.user!.id) {
          throw new AppError("Blood request not found", 404);
        }

        if (existing.status !== RequestStatus.OPEN) {
          throw new AppError("Only OPEN requests can be edited", 400);
        }

        const existingWithCounts = withFulfillmentCounts(existing);
        if (
          data.unitsNeeded !== undefined &&
          data.unitsNeeded < existingWithCounts.confirmedUnits
        ) {
          throw new AppError(
            "unitsNeeded cannot be less than already confirmed units",
            400
          );
        }

        const updated = await tx.bloodRequest.update({
          where: { id },
          data: {
            ...(data.city !== undefined ? { city: data.city } : {}),
            ...(data.hospital !== undefined ? { hospital: data.hospital } : {}),
            ...(data.bloodGroup !== undefined
              ? { bloodGroup: data.bloodGroup as BloodGroup }
              : {}),
            ...(data.unitsNeeded !== undefined
              ? { unitsNeeded: data.unitsNeeded }
              : {}),
            ...(data.requiredAt !== undefined
              ? { requiredAt: data.requiredAt }
              : {}),
            ...(data.urgency !== undefined
              ? { urgency: data.urgency as Urgency }
              : {}),
            ...(data.note !== undefined ? { note: data.note } : {}),
          },
          select: requestSelect,
        });

        const newDonorIds = await matchDonorsForRequest(tx, updated);
        return {
          request: withFulfillmentCounts(updated),
          newlyMatchedCount: newDonorIds.length,
        };
      }
    );

    res.status(200).json({ request, newlyMatchedCount });
  }
);

export const getRequestResponses = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = requestIdParamsSchema.parse(req.params);
    await findOwnedRequestOr404(id, req.user!.id);

    const rows = await prisma.donorResponse.findMany({
      where: { requestId: id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        status: true,
        respondedAt: true,
        createdAt: true,
        donor: {
          select: {
            id: true,
            name: true,
            phone: true,
            donorProfile: {
              select: {
                bloodGroup: true,
                city: true,
                isVerified: true,
              },
            },
          },
        },
      },
    });

    const responses = rows.map((row) => {
      const canRevealPhone =
        row.status === ResponseStatus.ACCEPTED ||
        row.status === ResponseStatus.DONATION_CONFIRMED;

      return {
        id: row.id,
        donorId: row.donor.id,
        donorName: row.donor.name,
        bloodGroup: row.donor.donorProfile?.bloodGroup ?? null,
        city: row.donor.donorProfile?.city ?? null,
        isVerified: row.donor.donorProfile?.isVerified ?? false,
        status: row.status,
        respondedAt: row.respondedAt,
        createdAt: row.createdAt,
        ...(canRevealPhone ? { phone: row.donor.phone } : {}),
      };
    });

    res.status(200).json({ responses });
  }
);

export const confirmDonation = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id, responseId } = confirmDonationParamsSchema.parse(req.params);
    const recipientId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT 1 FROM "BloodRequest" WHERE id = ${id} FOR UPDATE`;

      const request = await tx.bloodRequest.findUnique({
        where: { id },
        select: {
          id: true,
          recipientId: true,
          status: true,
          unitsNeeded: true,
          donations: {
            select: { units: true },
          },
        },
      });

      if (!request || request.recipientId !== recipientId) {
        throw new AppError("Blood request not found", 404);
      }

      if (request.status !== RequestStatus.OPEN) {
        throw new AppError(
          "Donations can only be confirmed for OPEN requests",
          400
        );
      }

      const response = await tx.donorResponse.findUnique({
        where: { id: responseId },
        select: {
          id: true,
          requestId: true,
          donorId: true,
          status: true,
        },
      });

      if (!response || response.requestId !== request.id) {
        throw new AppError("Donor response not found", 404);
      }

      if (response.status !== ResponseStatus.ACCEPTED) {
        throw new AppError(
          "Only ACCEPTED donor responses can be confirmed",
          400
        );
      }

      const confirmedSoFar = request.donations.reduce(
        (sum, d) => sum + d.units,
        0
      );

      if (confirmedSoFar >= request.unitsNeeded) {
        throw new AppError(
          "All required units for this request have already been confirmed",
          400
        );
      }

      const updatedCount = await tx.donorResponse.updateMany({
        where: {
          id: response.id,
          requestId: request.id,
          status: ResponseStatus.ACCEPTED,
        },
        data: {
          status: ResponseStatus.DONATION_CONFIRMED,
        },
      });

      if (updatedCount.count === 0) {
        throw new AppError(
          "Only ACCEPTED donor responses can be confirmed",
          400
        );
      }

      const now = new Date();

      const donation = await tx.donation.create({
        data: {
          requestId: request.id,
          donorId: response.donorId,
          responseId: response.id,
          confirmedById: recipientId,
          units: 1,
          donatedAt: now,
        },
        select: {
          id: true,
          requestId: true,
          donorId: true,
          responseId: true,
          confirmedById: true,
          units: true,
          donatedAt: true,
          createdAt: true,
        },
      });

      await tx.donorProfile.update({
        where: { userId: response.donorId },
        data: { lastDonationDate: now },
      });

      await syncDonorRecognition(tx, response.donorId);

      await createNotification(
        tx,
        response.donorId,
        "Donation confirmed",
        "Your blood donation has been confirmed. Thank you for saving a life!",
        "DONATION_CONFIRMED",
        request.id
      );

      const updatedResponse = await tx.donorResponse.findUnique({
        where: { id: response.id },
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

      const confirmedUnits = confirmedSoFar + donation.units;
      const remainingUnits = Math.max(0, request.unitsNeeded - confirmedUnits);

      return {
        donation,
        response: updatedResponse,
        confirmedUnits,
        remainingUnits,
      };
    });

    res.status(201).json(result);
  }
);

export const fulfilRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = requestIdParamsSchema.parse(req.params);

    const request = await prisma.$transaction(async (tx) => {
      const existing = await tx.bloodRequest.findUnique({
        where: { id },
        select: requestSelect,
      });

      if (!existing || existing.recipientId !== req.user!.id) {
        throw new AppError("Blood request not found", 404);
      }

      if (existing.status !== RequestStatus.OPEN) {
        throw new AppError("Only OPEN requests can be marked as fulfilled", 400);
      }

      const counts = withFulfillmentCounts(existing);
      if (counts.confirmedUnits !== existing.unitsNeeded) {
        throw new AppError(
          `Cannot fulfil request: ${counts.confirmedUnits} of ${existing.unitsNeeded} required units confirmed`,
          400
        );
      }

      const updated = await tx.bloodRequest.update({
        where: { id },
        data: { status: RequestStatus.FULFILLED },
        select: requestSelect,
      });

      return withFulfillmentCounts(updated);
    });

    res.status(200).json({ request });
  }
);

export const closeRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = requestIdParamsSchema.parse(req.params);
    const existing = await findOwnedRequestOr404(id, req.user!.id);

    if (existing.status !== RequestStatus.OPEN) {
      throw new AppError("Only OPEN requests can be closed", 400);
    }

    const request = await prisma.bloodRequest.update({
      where: { id },
      data: { status: RequestStatus.CLOSED },
      select: requestSelect,
    });

    res.status(200).json({ request: withFulfillmentCounts(request) });
  }
);
