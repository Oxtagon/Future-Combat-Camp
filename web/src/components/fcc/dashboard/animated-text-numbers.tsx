"use client";

import { Fragment } from "react";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { formatNumber } from "@/lib/format";

const numberPattern = /(\d+(?:[.,]\d+)*)/g;

function parseIndonesianNumber(raw: string) {
  return Number(raw.replace(/\./g, "").replace(",", "."));
}

function getFractionDigits(raw: string) {
  const decimal = raw.split(",")[1];
  return decimal ? Math.min(decimal.length, 2) : 0;
}

const tokenFormatters: Record<number, (value: number) => string> = {
  0: (value) => formatNumber(Math.round(value)),
  1: (value) =>
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value),
  2: (value) =>
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value),
};

export function AnimatedTextNumbers({ text }: { text: string }) {
  const parts = text.split(numberPattern);

  return (
    <>
      {parts.map((part, index) => {
        if (!/^\d/.test(part)) {
          return <Fragment key={index}>{part}</Fragment>;
        }

        const decimals = getFractionDigits(part);
        return (
          <CountUp
            key={index}
            to={parseIndonesianNumber(part)}
            formatter={tokenFormatters[decimals] ?? tokenFormatters[0]}
            className="tabular-nums"
          />
        );
      })}
    </>
  );
}
