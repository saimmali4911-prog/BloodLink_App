import { Router } from "express";
import { Role } from "@prisma/client";
import { createDonationReview } from "../controllers/donation.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, authorize(Role.DONOR, Role.RECIPIENT));

router.post("/:id/reviews", createDonationReview);

export default router;
