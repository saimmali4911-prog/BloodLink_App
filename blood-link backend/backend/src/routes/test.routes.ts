import { Request, Response, Router } from "express";
import { Role } from "@prisma/client";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/donor-only",
  authenticate,
  authorize(Role.DONOR),
  (req: Request, res: Response): void => {
    res.status(200).json({
      status: "ok",
      message: "Donor access granted",
      user: req.user,
    });
  }
);

router.get(
  "/admin-only",
  authenticate,
  authorize(Role.ADMIN),
  (req: Request, res: Response): void => {
    res.status(200).json({
      status: "ok",
      message: "Admin access granted",
      user: req.user,
    });
  }
);

export default router;
