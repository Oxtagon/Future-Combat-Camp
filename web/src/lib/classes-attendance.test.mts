import test from "node:test";
import assert from "node:assert/strict";

const helpers = await import(new URL("./classes-attendance.ts", import.meta.url).href);

test("helper kelas: absensi memakai hari terakhir terverifikasi dan membagi sesi", () => {
  const result = helpers.buildClassesAttendanceDay({
    now: new Date("2026-12-29T06:00:00.000Z"),
    sessions: [
      { date: "2026-12-28T00:00:00.000Z", startTime: "19:00", status: "SCHEDULED" },
      { date: "2026-12-28T00:00:00.000Z", startTime: "21:00", status: "SCHEDULED" },
      { date: "2026-12-28T00:00:00.000Z", startTime: "17:00", status: "CANCELLED" },
    ],
    attendances: [
      {
        id: "a1",
        status: "APPROVED",
        date: new Date("2026-12-28T00:00:00.000Z"),
        jenis: "Boxing",
        startTime: "19:00",
        memberName: "Member Satu",
      },
      {
        id: "a2",
        status: "EXPIRED",
        date: new Date("2026-12-28T00:00:00.000Z"),
        jenis: "Boxing",
        startTime: "19:00",
        memberName: "Member Expired",
      },
    ],
    visits: [
      {
        id: "v1",
        status: "APPROVED",
        createdAt: new Date(2026, 11, 28, 21, 10),
        name: "Rombongan",
        groupCount: 4,
      },
      {
        id: "v2",
        status: "APPROVED",
        createdAt: new Date(2026, 11, 28, 21, 20),
        name: "Visitor",
        groupCount: null,
      },
    ],
  });

  assert.equal(result.day.toISOString().slice(0, 10), "2026-12-28");
  assert.equal(result.totalPeople, 6);
  assert.equal(result.slots.length, 2);
  assert.equal(result.slots[0].title, "Sesi 1");
  assert.equal(result.slots[0].people, 1);
  assert.equal(result.slots[0].items[0].name, "Member Satu");
  assert.equal(result.slots[0].items[0].tone, "boxing");
  assert.equal(result.slots[1].title, "Sesi 2");
  assert.equal(result.slots[1].people, 5);
  assert.equal(result.slots[1].items[0].badge, "Visit");
});

test("helper kelas: hari yang dipilih dari grafik menampilkan absensi hari itu", () => {
  const result = helpers.buildClassesAttendanceDay({
    now: new Date("2026-12-29T06:00:00.000Z"),
    dayIso: "2026-12-29",
    sessions: [
      { date: "2026-12-28T00:00:00.000Z", startTime: "19:00", status: "SCHEDULED" },
      { date: "2026-12-29T00:00:00.000Z", startTime: "19:00", status: "SCHEDULED" },
      { date: "2026-12-29T00:00:00.000Z", startTime: "21:00", status: "SCHEDULED" },
    ],
    attendances: [
      {
        id: "a1",
        status: "APPROVED",
        date: new Date("2026-12-28T00:00:00.000Z"),
        jenis: "Boxing",
        startTime: "19:00",
        memberName: "Member Kemarin",
      },
      {
        id: "a2",
        status: "APPROVED",
        date: new Date("2026-12-29T00:00:00.000Z"),
        jenis: "Muay Thai",
        startTime: "19:00",
        memberName: "Member Hari Ini",
      },
    ],
    visits: [],
  });

  assert.equal(result.day.toISOString().slice(0, 10), "2026-12-29");
  assert.equal(result.totalPeople, 1);
  assert.equal(result.slots.length, 2);
  assert.equal(result.slots[0].items[0].name, "Member Hari Ini");
  assert.equal(result.slots[0].items[0].tone, "muay-thai");
  assert.equal(result.slots[1].items.length, 0);
});

test("helper kelas: tanpa data kembali ke hari ini dan satu sesi kosong", () => {
  const result = helpers.buildClassesAttendanceDay({
    now: new Date("2026-12-29T06:00:00.000Z"),
    sessions: [],
    attendances: [],
    visits: [],
  });

  assert.equal(result.day.toISOString().slice(0, 10), "2026-12-29");
  assert.equal(result.totalPeople, 0);
  assert.equal(result.slots.length, 1);
  assert.equal(result.slots[0].title, "Sesi 1");
  assert.deepEqual(result.slots[0].items, []);
});
