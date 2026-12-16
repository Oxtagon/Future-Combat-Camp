"use client";

import { useEffect, useState } from "react";

export const QR_ROTATION_MS = 60_000;

function tokenForBucket(baseCode: string, bucket: number): string {
  const hash = Math.imul(bucket + 1, 2654435761) >>> 0;
  const suffix = hash.toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `${baseCode}-${suffix}`;
}

export function buildRotatingCode(baseCode: string, now = Date.now()): string {
  return tokenForBucket(baseCode, Math.floor(now / QR_ROTATION_MS));
}

/** Strips the rotating 4-character suffix before looking up a queue item. */
export function normalizeQrCode(value: string): string {
  const trimmed = value.trim().toUpperCase();
  const match = /^([A-Z]+-[A-Z0-9]{6})-[A-Z0-9]{4}$/.exec(trimmed);
  return match ? match[1] : trimmed;
}

export function useRotatingCode(baseCode: string, active = true) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;

    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);

    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [active]);

  const bucket = now === null ? null : Math.floor(now / QR_ROTATION_MS);
  const code = bucket === null ? baseCode : tokenForBucket(baseCode, bucket);
  const elapsed = now === null ? 0 : now % QR_ROTATION_MS;
  const secondsLeft =
    now === null ? 60 : Math.max(1, Math.ceil((QR_ROTATION_MS - elapsed) / 1000));
  const progress = now === null ? 1 : Math.max(0, 1 - elapsed / QR_ROTATION_MS);

  return { code, secondsLeft, progress };
}
