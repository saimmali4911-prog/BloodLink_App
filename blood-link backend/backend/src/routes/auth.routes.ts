import { Router } from "express";
import { Role } from "@prisma/client";
import { login, me, register } from "../controllers/auth.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get(
  "/me",
  authenticate,
  authorize(Role.DONOR, Role.RECIPIENT, Role.ADMIN),
  me
);

export default router;
