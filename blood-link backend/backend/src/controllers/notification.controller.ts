import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

const listNotificationsQuerySchema = z.object({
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

const notificationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Notification ID is required"),
});

export const listMyNotifications = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = listNotificationsQuerySchema.parse(req.query);
    const skip = (page - 1) * limit;
    const userId = req.user!.id;

    const [total, unreadCount, notifications] = await prisma.$transaction([
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          body: true,
          type: true,
          referenceId: true,
          isRead: true,
          createdAt: true,
        },
      }),
    ]);

    res.status(200).json({
      unreadCount,
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }
);

export const markNotificationRead = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = notificationIdParamsSchema.parse(req.params);
    const userId = req.user!.id;

    const existing = await prisma.notification.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing || existing.userId !== userId) {
      throw new AppError("Notification not found", 404);
    }

    const notification = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
      select: {
        id: true,
        title: true,
        body: true,
        type: true,
        referenceId: true,
        isRead: true,
        createdAt: true,
      },
    });

    res.status(200).json({ notification });
  }
);

export const markAllNotificationsRead = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await prisma.notification.updateMany({
      where: {
        userId: req.user!.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    res.status(200).json({ updatedCount: result.count });
  }
);
