import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { prisma } from "./db";

export function hashBossToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export async function createBossToken(draftId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashBossToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.bossToken.create({
    data: { draftId, tokenHash, expiresAt },
  });

  return { rawToken, expiresAt };
}

export async function findValidBossToken(rawToken: string) {
  if (!rawToken || rawToken.length < 16) return { status: "INVALID" as const, record: null };

  const tokenHash = hashBossToken(rawToken);
  const record = await prisma.bossToken.findUnique({
    where: { tokenHash },
    include: {
      draft: {
        include: {
          items: {
            include: { batch: { include: { product: true } } },
            orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
          },
        },
      },
    },
  });

  if (!record) return { status: "INVALID" as const, record: null };
  const expectedBuf = Buffer.from(record.tokenHash, "hex");
  const actualBuf = Buffer.from(tokenHash, "hex");
  if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
    return { status: "INVALID" as const, record: null };
  }
  if (record.consumedAt) return { status: "CONSUMED" as const, record: null };
  if (record.expiresAt.getTime() < Date.now()) return { status: "EXPIRED" as const, record: null };

  return { status: "VALID" as const, record };
}
