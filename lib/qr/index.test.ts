import { describe, expect, it } from "vitest";
import { createQrToken, QR_TOKEN_TTL_SECONDS, verifyQrToken } from "./index";

const agencyId = "11111111-1111-4111-8111-111111111111";
const workerId = "22222222-2222-4222-8222-222222222222";
const options = { secret: "test-qr-secret", now: 1_800_000_000_000 };

describe("QR tokens", () => {
  it("round-trips a valid token", () => {
    const { token } = createQrToken(agencyId, workerId, options);
    const payload = verifyQrToken(token, options);

    expect(payload).toMatchObject({ v: 1, a: agencyId, w: workerId });
  });

  it("rejects a changed payload", () => {
    const { token } = createQrToken(agencyId, workerId, options);
    const changed = `${token.slice(0, -2)}xy`;
    expect(verifyQrToken(changed, options)).toBeNull();
  });

  it("rejects an expired token", () => {
    const { token } = createQrToken(agencyId, workerId, options);
    const later = {
      secret: options.secret,
      now: options.now + (QR_TOKEN_TTL_SECONDS + 1) * 1000,
    };
    expect(verifyQrToken(token, later)).toBeNull();
  });

  it("throws without a signing secret", () => {
    expect(() => createQrToken(agencyId, workerId, { secret: "" })).toThrow(
      "QR_SIGNING_SECRET",
    );
  });
});
