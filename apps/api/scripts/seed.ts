import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { prisma } from "../src/config/database.js";

const users = [
  { email: "admin@example.com", password: "admin12345", fullName: "Admin User", role: "ADMIN" as const },
  { email: "radiologist@example.com", password: "radio12345", fullName: "Radiologist One", role: "RADIOLOGIST" as const },
  { email: "doctor@example.com", password: "doctor12345", fullName: "Doctor One", role: "DOCTOR" as const },
  { email: "patient@example.com", password: "patient12345", fullName: "Patient One", role: "PATIENT" as const },
  { email: "patient2@example.com", password: "patient12345", fullName: "Patient Two", role: "PATIENT" as const },
];

async function seed(client: PrismaClient = prisma) {
  for (const user of users) {
    const existing = await client.user.findUnique({ where: { email: user.email } });
    if (existing) continue;
    await client.user.create({
      data: {
        email: user.email,
        passwordHash: await argon2.hash(user.password),
        fullName: user.fullName,
        role: user.role,
      },
    });
  }
  console.log("Seeded users");
}

seed()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

export { seed };
