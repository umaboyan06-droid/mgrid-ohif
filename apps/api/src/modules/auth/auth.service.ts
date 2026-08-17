import { type UserRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { hashPassword, verifyPassword, generateAccessToken, generateRefreshToken } from "../../shared/crypto.js";
import { BadRequestError, UnauthorizedError, ConflictError } from "../../domain/errors/app-errors.js";
import type { RegisterInput, LoginInput } from "@mini-shealth/shared";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<{ userId: string; tokens: AuthTokens }> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError("Email already registered");
    }
    const passwordHash = await hashPassword(input.password);
    const user = await this.users.create({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: input.role,
    });
    const tokens = this.generateTokens(user.id, user.email, user.role);
    return { userId: user.id, tokens };
  }

  async login(input: LoginInput): Promise<{ userId: string; tokens: AuthTokens }> {
    const user = await this.users.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }
    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Invalid credentials");
    }
    const tokens = this.generateTokens(user.id, user.email, user.role);
    return { userId: user.id, tokens };
  }

  private generateTokens(userId: string, email: string, role: string): AuthTokens {
    const payload = { userId, email, role };
    return {
      accessToken: generateAccessToken(payload),
      refreshToken: generateRefreshToken(payload),
    };
  }
}
