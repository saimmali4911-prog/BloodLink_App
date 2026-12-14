import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

const donationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Donation ID is required"),
});

const optionalCommentSchema = z.preprocess(
  (v) => (v === "" ? null : v),
  z
    .string()
    .trim()
    .max(300, "Comment must be at most 300 characters")
    .nullable()
    .optional()
);

const createReviewSchema = z.object({
  rating: z
    .number({ message: "rating must be an integer between 1 and 5" })
    .int("rating must be an integer")
    .min(1, "rating must be at least 1")
    .max(5, "rating cannot exceed 5"),
  comment: optionalCommentSchema,
});

export const createDonationReview = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = donationIdParamsSchema.parse(req.params);
    const data = createReviewSchema.parse(req.body ?? {});
    const reviewerId = req.user!.id;

    const donation = await prisma.donation.findUnique({
      where: { id },
      select: {
        id: true,
        donorId: true,
        confirmedById: true,
      },
    });

    if (!donation) {
      throw new AppError("Donation not found", 404);
    }

    let revieweeId: string;
    if (reviewerId === donation.donorId) {
      revieweeId = donation.confirmedById;
    } else if (reviewerId === donation.confirmedById) {
      revieweeId = donation.donorId;
    } else {
      throw new AppError("Donation not found", 404);
    }

    const existing = await prisma.review.findUnique({
      where: {
        donationId_reviewerId: {
          donationId: donation.id,
          reviewerId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new AppError("You have already reviewed this donation", 409);
    }

    try {
      const review = await prisma.review.create({
        data: {
          donationId: donation.id,
          reviewerId,
          revieweeId,
          rating: data.rating,
          comment: data.comment ?? null,
        },
        select: {
          id: true,
          donationId: true,
          reviewerId: true,
          revieweeId: true,
          rating: true,
          comment: true,
          createdAt: true,
        },
      });

      res.status(201).json({ review });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new AppError("You have already reviewed this donation", 409);
      }
      throw err;
    }
  }
);
