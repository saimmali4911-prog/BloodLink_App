import { Router } from "express";
import { Role } from "@prisma/client";
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../controllers/notification.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(
  authenticate,
  authorize(Role.DONOR, Role.RECIPIENT, Role.ADMIN)
);

router.get("/", listMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);

export default router;
