import { Router, Request, Response } from "express";
import { z } from "zod";
import { AuthService } from "./auth.service.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { asyncHandler } from "../../shared/middleware.js";
import { created, ok } from "../../shared/response.js";
import { requireAuth } from "./guards/jwt.guard.js";
import { registerSchema, loginSchema, userResponseSchema } from "@mini-shealth/shared";
import { BadRequestError } from "../../domain/errors/app-errors.js";
import { verifyToken, generateAccessToken } from "../../shared/crypto.js";

const authService = new AuthService(userRepository);
const router = Router();

function validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestError(result.error.errors.map((e) => e.message).join("; "));
  }
  return result.data;
}

router.post(
  "/register",
  asyncHandler(async (req: Request, res: Response) => {
    const input = validateBody(registerSchema, req.body);
    const { userId, tokens } = await authService.register({ ...input, role: input.role ?? "PATIENT" });
    created(res, {
      userId,
      tokens,
      user: userResponseSchema.parse({
        id: userId,
        email: input.email,
        fullName: input.fullName,
        role: input.role,
        emailVerified: false,
        createdAt: new Date().toISOString(),
      }),
    });
  })
);

router.post(
  "/login",
  asyncHandler(async (req: Request, res: Response) => {
    const input = validateBody(loginSchema, req.body);
    const result = await authService.login(input);
    ok(res, result);
  })
);

router.post(
  "/refresh",
  asyncHandler(async (req: Request, res: Response) => {
    const token = req.body?.refreshToken;
    if (!token) throw new BadRequestError("Refresh token required");
    const payload = verifyToken(token);
    const user = await userRepository.findById(payload.userId);
    if (!user) throw new BadRequestError("User not found");
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
    ok(res, { accessToken });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await userRepository.findById(req.user!.userId);
    if (!user) throw new BadRequestError("User not found");
    ok(res, userResponseSchema.parse({ ...user, createdAt: user.createdAt.toISOString() }));
  })
);

export default router;
