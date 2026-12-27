import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { BloodGroup, Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { signAccessToken } from "../utils/jwt";
import { asyncHandler } from "../utils/asyncHandler";

const BLOOD_GROUPS = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

const optionalEmailSchema = z.preprocess(
  (val) => (val === "" || val === null ? undefined : val),
  z
    .string()
    .trim()
    .email("Invalid email format")
    .transform((v) => v.toLowerCase())
    .optional()
);

const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .refine((v) => /^03\d{9}$/.test(v), {
        message: "Phone number must be exactly 11 digits (03XXXXXXXXX)",
      }),
    email: optionalEmailSchema,
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(["DONOR", "RECIPIENT"], {
      message: "Role must be DONOR or RECIPIENT",
    }),
    city: z.string().trim().min(1, "City cannot be empty").optional(),
    bloodGroup: z
      .enum(BLOOD_GROUPS, {
        message:
          "bloodGroup must be one of A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG",
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "DONOR") {
      if (!data.city) {
        ctx.addIssue({
          code: "custom",
          path: ["city"],
          message: "City is required for donors",
        });
      }
      if (!data.bloodGroup) {
        ctx.addIssue({
          code: "custom",
          path: ["bloodGroup"],
          message: "Blood group is required for donors",
        });
      }
    }
  });

const loginSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .min(1, "Phone cannot be empty")
      .transform((v) => v.replace(/[\s-]+/g, ""))
      .optional(),
    email: z
      .string()
      .trim()
      .email("Invalid email format")
      .transform((v) => v.toLowerCase())
      .optional(),
    password: z.string().min(1, "Password is required"),
  })
  .refine((data) => Boolean(data.phone || data.email), {
    message: "Phone or email is required",
    path: ["phone"],
  });

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  donorProfile: {
    select: {
      id: true,
      city: true,
      bloodGroup: true,
      lastDonationDate: true,
      isAvailable: true,
      isVerified: true,
      level: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.UserSelect;

type SafeUserWithProfile = Prisma.UserGetPayload<{
  select: typeof safeUserSelect;
}>;

function formatUserResponse(user: SafeUserWithProfile) {
  const { donorProfile, ...baseUser } = user;
  if (user.role === Role.DONOR) {
    return { ...baseUser, donorProfile };
  }
  return baseUser;
}

export const register = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const data = registerSchema.parse(req.body);

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: data.phone },
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
      select: { id: true },
    });

    if (existingUser) {
      throw new AppError(
        "An account with this phone number or email already exists",
        409
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const createdUser = await prisma.user.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        passwordHash,
        role: data.role as Role,
        donorProfile:
          data.role === "DONOR"
            ? {
                create: {
                  city: data.city!,
                  bloodGroup: data.bloodGroup! as BloodGroup,
                },
              }
            : undefined,
      },
      select: safeUserSelect,
    });

    const token = signAccessToken({
      userId: createdUser.id,
      role: createdUser.role,
    });

    res.status(201).json({
      token,
      user: formatUserResponse(createdUser),
    });
  }
);

export const login = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: data.phone ? { phone: data.phone } : { email: data.email! },
      select: {
        ...safeUserSelect,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new AppError("Invalid credentials", 401);
    }

    const passwordMatches = await bcrypt.compare(
      data.password,
      user.passwordHash
    );
    if (!passwordMatches) {
      throw new AppError("Invalid credentials", 401);
    }

    if (!user.isActive) {
      throw new AppError("Account is inactive or suspended", 403);
    }

    const { passwordHash: _passwordHash, ...safeUser } = user;

    const token = signAccessToken({
      userId: safeUser.id,
      role: safeUser.role,
    });

    res.status(200).json({
      token,
      user: formatUserResponse(safeUser),
    });
  }
);

export const me = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: safeUserSelect,
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    res.status(200).json({
      user: formatUserResponse(user),
    });
  }
);
