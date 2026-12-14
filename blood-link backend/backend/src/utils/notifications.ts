import { Prisma } from "@prisma/client";

export async function createNotification(
  tx: Prisma.TransactionClient,
  userId: string,
  title: string,
  body: string,
  type: string,
  referenceId?: string | null
) {
  const notification = await tx.notification.create({
    data: {
      userId,
      title,
      body,
      type,
      referenceId: referenceId ?? null,
    },
    select: {
      id: true,
      userId: true,
      title: true,
      body: true,
      type: true,
      referenceId: true,
      isRead: true,
      createdAt: true,
    },
  });

  // TODO: Send Firebase Cloud Messaging (FCM) push notification to userId

  return notification;
}
