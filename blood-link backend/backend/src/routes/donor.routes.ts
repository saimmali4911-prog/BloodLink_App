import { Router } from "express";
import { Role } from "@prisma/client";
import {
  acceptMatchedRequest,
  declineMatchedRequest,
  getDonationHistory,
  getDonorProgress,
  getLatestReport,
  getMatchedRequests,
  getMyReviews,
  getProfile,
  updateAvailability,
  updateProfile,
  uploadReport,
} from "../controllers/donor.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { uploadReportMiddleware } from "../middleware/upload.middleware";

const router = Router();

router.use(authenticate, authorize(Role.DONOR));

router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.patch("/availability", updateAvailability);
router.post("/report", uploadReportMiddleware, uploadReport);
router.get("/report", getLatestReport);
router.get("/requests", getMatchedRequests);
router.post("/requests/:id/accept", acceptMatchedRequest);
router.post("/requests/:id/decline", declineMatchedRequest);
router.get("/history", getDonationHistory);
router.get("/reviews", getMyReviews);
router.get("/progress", getDonorProgress);

export default router;
