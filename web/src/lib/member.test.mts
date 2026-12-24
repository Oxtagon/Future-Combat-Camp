import test from "node:test";
import assert from "node:assert/strict";
import type {
  MemberProfile,
  MemberScheduleResponse,
  MemberScheduleSession,
} from "./member";

const helpers = await import(new URL("./member.ts", import.meta.url).href);

test("helper member: tanggal API dan label kategori", () => {
  assert.equal(helpers.apiDateOnly("2026-12-23T00:00:00.000Z"), "2026-12-23");
  assert.equal(helpers.apiDateOnly("bukan-tanggal"), "bukan-tanggal");
  assert.equal(helpers.categoryLabel("UMUM"), "Umum");
  assert.equal(helpers.categoryLabel("PELAJAR"), "Pelajar");
  assert.equal(helpers.categoryApi("Umum"), "UMUM");
  assert.equal(helpers.categoryApi("Pelajar"), "PELAJAR");
});

test("helper member: membership aktif, sisa hari, dan progres", () => {
  const now = new Date(2026, 11, 23, 10, 0, 0);
  const profile = {
    status: "APPROVED",
    memberships: [
      {
        id: "m-lama",
        startDate: "2026-11-01T00:00:00.000Z",
        endDate: "2026-11-30T00:00:00.000Z",
        status: "EXPIRED",
      },
      {
        id: "m-aktif",
        startDate: "2026-12-01T00:00:00.000Z",
        endDate: "2026-12-31T00:00:00.000Z",
        status: "ACTIVE",
      },
      {
        id: "m-depan",
        startDate: "2027-01-01T00:00:00.000Z",
        endDate: "2027-01-31T00:00:00.000Z",
        status: "ACTIVE",
      },
    ],
  } as unknown as MemberProfile;

  const active = helpers.getActiveMembership(profile, now);
  assert.equal(active?.id, "m-depan");
  assert.equal(helpers.daysUntil("2026-12-31T00:00:00.000Z", now), 8);
  assert.equal(
    helpers.membershipProgress(
      "2026-12-01T00:00:00.000Z",
      "2026-12-31T00:00:00.000Z",
      now,
    ),
    73,
  );
  assert.deepEqual(
    helpers.memberStatusView(profile, helpers.getActiveMembership(profile, now)),
    { label: "Member aktif", active: true },
  );
  assert.deepEqual(
    helpers.memberStatusView({ status: "PENDING" }, null),
    {
      label: "Pending",
      active: false,
    },
  );
  assert.deepEqual(
    helpers.memberStatusView({ status: "APPROVED" }, null),
    { label: "Expired", active: false },
  );
});

test("helper member: status absensi dan format sesi", () => {
  assert.deepEqual(helpers.attendanceStatusView("APPROVED"), {
    label: "Hadir",
    eventStatus: "present",
  });
  assert.deepEqual(helpers.attendanceStatusView("PENDING"), {
    label: "Menunggu",
    eventStatus: "not-started",
  });
  assert.deepEqual(helpers.attendanceStatusView("REJECTED"), {
    label: "Ditolak",
    eventStatus: "absent",
  });
  assert.deepEqual(helpers.attendanceStatusView("EXPIRED"), {
    label: "Kedaluwarsa",
    eventStatus: "absent",
  });
  assert.equal(helpers.formatTimeRange("19:00", "21:00"), "19.00–21.00");
});

test("helper member: jadwal class, hari, dan slot waktu dari sesi DB", () => {
  const now = new Date(2026, 11, 23, 10, 0, 0);
  const replacement = {
    id: "sesi-ganti",
    classId: "kelas-b",
    class: { id: "kelas-b", jenis: "Muay Thai" },
    date: "2026-12-26T00:00:00.000Z",
    startTime: "09:00",
    endTime: "11:00",
    capacity: 8,
    status: "SCHEDULED",
  };
  const schedule = {
    classId: "kelas-a",
    sessions: [
      {
        id: "sesi-1",
        classId: "kelas-a",
        class: { id: "kelas-a", jenis: "Boxing" },
        date: "2026-12-24T00:00:00.000Z",
        startTime: "19:00",
        endTime: "21:00",
        capacity: 10,
        status: "SCHEDULED",
        scheduleChange: null,
      },
      {
        id: "sesi-2",
        classId: "kelas-a",
        class: { id: "kelas-a", jenis: "Boxing" },
        date: "2026-12-26T00:00:00.000Z",
        startTime: "21:00",
        endTime: "23:00",
        capacity: 10,
        status: "SCHEDULED",
        scheduleChange: {
          id: "change-1",
          originalSessionId: "sesi-2",
          type: "PINDAH_JADWAL",
          replacementSessionId: "sesi-ganti",
          replacementSession: replacement,
          reason: "Turnamen",
          adminId: "admin",
          createdAt: "2026-12-23T01:00:00.000Z",
        },
      },
      {
        id: "sesi-libur",
        classId: "kelas-a",
        class: { id: "kelas-a", jenis: "Boxing" },
        date: "2026-12-27T00:00:00.000Z",
        startTime: "07:00",
        endTime: "09:00",
        capacity: 10,
        status: "SCHEDULED",
        scheduleChange: {
          id: "change-2",
          originalSessionId: "sesi-libur",
          type: "LIBUR",
          replacementSessionId: null,
          replacementSession: null,
          reason: "Hari libur",
          adminId: "admin",
          createdAt: "2026-12-23T01:00:00.000Z",
        },
      },
      {
        id: "sesi-lama",
        classId: "kelas-a",
        class: { id: "kelas-a", jenis: "Boxing" },
        date: "2026-12-20T00:00:00.000Z",
        startTime: "06:00",
        endTime: "08:00",
        capacity: 10,
        status: "SCHEDULED",
        scheduleChange: null,
      },
    ],
  } as unknown as MemberScheduleResponse;

  const changes = helpers.getScheduleChangesForClass(schedule) as {
    change: { id: string };
    originalSession: MemberScheduleSession;
  }[];
  assert.deepEqual(
    changes.map((row) => row.change.id),
    ["change-1", "change-2"],
  );
  assert.deepEqual(
    helpers
      .upcomingWeekdayLabels(schedule.sessions, now)
      .sort(),
    ["Kam", "Sab"].sort(),
  );
  assert.deepEqual(helpers.uniqueSessionTimes(schedule.sessions, now), [
    { startTime: "19:00", endTime: "21:00" },
    { startTime: "21:00", endTime: "23:00" },
  ]);
});

test("helper member: paket perpanjangan mengikuti kategori dan tarif Q18", () => {
  assert.deepEqual(helpers.membershipPackageOptions("PELAJAR"), [
    { months: 1, title: "1 Bulan", price: 250_000 },
    { months: 3, title: "3 Bulan", price: 750_000 },
    { months: 6, title: "6 Bulan", price: 1_500_000 },
  ]);
  assert.deepEqual(helpers.membershipPackageOptions("UMUM"), [
    { months: 1, title: "1 Bulan", price: 350_000 },
    { months: 3, title: "3 Bulan", price: 1_050_000 },
    { months: 6, title: "6 Bulan", price: 2_100_000 },
  ]);
});

test("helper member: status pengajuan dan format waktu Private Training", () => {
  assert.deepEqual(helpers.approvalStatusView("PENDING"), {
    label: "Menunggu",
    tone: "pending",
  });
  assert.deepEqual(helpers.approvalStatusView("APPROVED"), {
    label: "Disetujui",
    tone: "approved",
  });
  assert.deepEqual(helpers.approvalStatusView("REJECTED"), {
    label: "Ditolak",
    tone: "rejected",
  });
  assert.equal(helpers.formatPrivateTrainingTime("16:00"), "16.00");
  assert.equal(helpers.formatPrivateTrainingTime("16.00"), "16.00");
});
