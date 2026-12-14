import { Router } from "express";
import { Role } from "@prisma/client";
import {
  closeRequest,
  confirmDonation,
  createRequest,
  fulfilRequest,
  getRequestById,
  getRequestResponses,
  listMyRequests,
  updateRequest,
} from "../controllers/request.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, authorize(Role.RECIPIENT));

router.post("/", createRequest);
router.get("/mine", listMyRequests);
router.get("/:id/responses", getRequestResponses);
router.post("/:id/responses/:responseId/confirm", confirmDonation);
router.get("/:id", getRequestById);
router.put("/:id", updateRequest);
router.patch("/:id/fulfil", fulfilRequest);
router.patch("/:id/close", closeRequest);

export default router;
