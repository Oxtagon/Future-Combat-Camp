export function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatRupiah(value: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;
}

export function formatRupiahSigned(value: number) {
  return `${value >= 0 ? "+" : "-"} ${formatRupiah(Math.abs(value))}`;
}

export function formatRupiahCompact(value: number) {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} M`;
  }

  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} jt`;
  }

  if (value >= 1_000) {
    return `Rp ${(value / 1_000).toLocaleString("id-ID", {
      maximumFractionDigits: 0,
    })} rb`;
  }

  return `Rp ${formatNumber(value)}`;
}

export function formatRupiahCompactRounded(value: number) {
  return formatRupiahCompact(Math.round(value));
}

export function formatSignedPercent(value: number, trend: "up" | "down") {
  return `${trend === "up" ? "+" : "-"}${value}%`;
}
