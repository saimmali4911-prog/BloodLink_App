import { Router } from "express";
import { Role } from "@prisma/client";
import {
  getDashboard,
  getReportById,
  listAdminRequests,
  listAuditLogs,
  listReports,
  listUsers,
  rejectReport,
  suspendUser,
  unsuspendUser,
  verifyReport,
} from "../controllers/admin.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get("/dashboard", getDashboard);
router.get("/users", listUsers);
router.patch("/users/:id/suspend", suspendUser);
router.patch("/users/:id/unsuspend", unsuspendUser);
router.get("/requests", listAdminRequests);
router.get("/reports", listReports);
router.get("/reports/:id", getReportById);
router.post("/reports/:id/verify", verifyReport);
router.post("/reports/:id/reject", rejectReport);
router.get("/audit-logs", listAuditLogs);

export default router;
