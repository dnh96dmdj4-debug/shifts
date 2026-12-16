import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const QR_TOKEN_TTL_SECONDS = 30;

const payloadSchema = z.object({
  v: z.literal(1),
  a: z.string().uuid(),
  w: z.string().uuid(),
  exp: z.number().int(),
  n: z.string().min(4),
});

export type QrPayload = z.infer<typeof payloadSchema>;

type TokenOptions = {
  now?: number;
  secret?: string;
};

function secretFor(options: TokenOptions): string {
  const secret = options.secret || process.env.QR_SIGNING_SECRET;
  if (!secret) {
    throw new Error("QR_SIGNING_SECRET is not configured");
  }
  return secret;
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signature(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createQrToken(
  agencyId: string,
  workerId: string,
  options: TokenOptions = {},
): { token: string; expiresAt: number } {
  const now = options.now ?? Date.now();
  const expiresAt = Math.floor(now / 1000) + QR_TOKEN_TTL_SECONDS;
  const payload = encode({
    v: 1,
    a: agencyId,
    w: workerId,
    exp: expiresAt,
    n: randomUUID(),
  });

  return {
    token: `${payload}.${signature(payload, secretFor(options))}`,
    expiresAt: expiresAt * 1000,
  };
}

export function verifyQrToken(
  token: string,
  options: TokenOptions = {},
): QrPayload | null {
  const [payload, suppliedSignature, extra] = token.split(".");
  if (!payload || !suppliedSignature || extra) return null;

  const expected = signature(payload, secretFor(options));
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(suppliedSignature);
  if (
    expectedBytes.length !== suppliedBytes.length ||
    !timingSafeEqual(expectedBytes, suppliedBytes)
  ) {
    return null;
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = payloadSchema.safeParse(decoded);
  if (!parsed.success) return null;
  if (parsed.data.exp <= Math.floor((options.now ?? Date.now()) / 1000)) {
    return null;
  }

  return parsed.data;
}
