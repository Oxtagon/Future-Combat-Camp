import test from "node:test";
import assert from "node:assert/strict";

const validationHref = new URL("./validation.ts", import.meta.url).href;
const qrHref = new URL("./qr.ts", import.meta.url).href;

test("validasi server menolak input publik tidak valid", async () => {
  const { requiredEmail, requiredPhone, requiredDateOnly, requiredPassword, membershipPeriod } =
    await import(validationHref);

  assert.throws(() => requiredEmail("bukan-email"), (error: unknown) => (error as { status?: number }).status === 422);
  assert.throws(() => requiredPhone("abc"), (error: unknown) => (error as { status?: number }).status === 422);
  assert.throws(() => requiredDateOnly("2026-02-30", "Tanggal"), (error: unknown) => (error as { status?: number }).status === 422);
  assert.throws(() => requiredPassword("pendek"), (error: unknown) => (error as { status?: number }).status === 422);

  const period = membershipPeriod(new Date("2026-01-01T00:00:00.000Z"), 1);
  assert.equal(period.startDate.toISOString().slice(0, 10), "2026-01-01");
  assert.equal(period.endDate.toISOString().slice(0, 10), "2026-01-31");

  const endOfMonth = membershipPeriod(new Date("2026-01-31T00:00:00.000Z"), 1);
  assert.equal(endOfMonth.endDate.toISOString().slice(0, 10), "2026-02-28");

  const threeMonths = membershipPeriod(new Date("2026-12-15T00:00:00.000Z"), 3);
  assert.equal(threeMonths.endDate.toISOString().slice(0, 10), "2027-03-14");
});

test("token QR dibuat acak dan berumur 15 menit", async () => {
  const { generateQrToken, QR_TTL_MS } = await import(qrHref);
  const first = generateQrToken(new Date(2026, 11, 31, 10));
  const second = generateQrToken(new Date(2026, 11, 31, 10));
  assert.match(first, /^FCC-311226-[A-Za-z0-9]{4}$/);
  assert.notEqual(first, second);
  assert.equal(QR_TTL_MS, 15 * 60 * 1000);
});
