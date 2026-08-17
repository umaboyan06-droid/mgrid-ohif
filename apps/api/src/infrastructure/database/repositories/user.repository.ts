import { PrismaClient } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { UserEntity } from "../../../domain/entities/index.js";

export class UserRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    role: UserEntity["role"];
  }): Promise<UserEntity> {
    return this.client.user.create({ data });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.client.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.client.user.findUnique({ where: { id } });
  }

  async findManyByRole(role: UserEntity["role"]): Promise<UserEntity[]> {
    return this.client.user.findMany({ where: { role } });
  }

  async search(query: string, limit = 20): Promise<UserEntity[]> {
    return this.client.user.findMany({
      where: {
        OR: [
          { email: { contains: query, mode: "insensitive" } },
          { fullName: { contains: query, mode: "insensitive" } },
        ],
      },
      take: limit,
    });
  }
}

export const userRepository = new UserRepository();
