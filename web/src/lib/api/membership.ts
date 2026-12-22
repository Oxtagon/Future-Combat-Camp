import type { Prisma } from "@/generated/prisma/client";
import { ApiError } from "./errors";
import { startOfUtcDay } from "./validation";

type MembershipDb = Pick<Prisma.TransactionClient, "member" | "membership">;

export async function expireMemberPasses(
  db: MembershipDb,
  memberId: string,
  now = new Date(),
): Promise<void> {
  await db.membership.updateMany({
    where: {
      memberId,
      status: "ACTIVE",
      endDate: { lt: startOfUtcDay(now) },
    },
    data: { status: "EXPIRED" },
  });
}

/** BR-02: hanya Member Approved dengan Membership aktif dan belum lewat endDate. */
export async function assertActiveMembership(
  db: MembershipDb,
  memberId: string,
  now = new Date(),
) {
  const member = await db.member.findUnique({
    where: { id: memberId },
    include: { memberships: { orderBy: { endDate: "desc" } } },
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");
  if (member.status !== "APPROVED") {
    throw new ApiError(409, "Akun member belum aktif.");
  }

  await expireMemberPasses(db, memberId, now);
  const today = startOfUtcDay(now);
  const active = member.memberships.find(
    (item) =>
      item.status === "ACTIVE" &&
      startOfUtcDay(item.startDate) <= today &&
      startOfUtcDay(item.endDate) >= today,
  );
  if (!active) {
    throw new ApiError(409, "Membership tidak aktif atau sudah berakhir.");
  }
  return { member, membership: active };
}
