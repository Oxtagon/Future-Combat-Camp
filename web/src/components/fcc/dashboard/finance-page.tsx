"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { cn } from "@/lib/utils";
import { formatNumber, formatRupiahSigned } from "@/lib/format";
import { formatDateLongId } from "@/lib/date";
import { categoryLabel } from "@/lib/member";
import { MoneyLineChart } from "./charts";
import { Badge, DashboardCard, SegmentedPills, type BadgeTone } from "./ui";
import { ChartLegendItem, Field, Notice, PageBottomSpace, PageHeader, SelectField, fieldClassName } from "./page-ui";
import { apiGet, apiPostForm, apiPostJson } from "@/lib/dashboard-client";

type DbTransaction = {
  id: string;
  type: "MEMBERSHIP" | "VISIT";
  referenceId: string;
  category: string;
  amount: number;
  paymentMethod: string;
  status: string;
  confirmedAt: string | null;
  visit: {
    id: string;
    name: string;
    groupCount: number | null;
    category: "UMUM" | "PELAJAR";
    class: { jenis: string };
  } | null;
  membership: {
    memberName: string;
    category: "UMUM" | "PELAJAR";
    class: { jenis: string };
  } | null;
};
type DbExpense = {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  proof: string | null;
  admin: { id: string; name: string } | null;
};

type ListItem = {
  id: string;
  date: string;
  type: "Membership" | "Visit" | "Pengeluaran";
  description: string;
  amount: number;
  admin: string;
  proof: string | null;
  confirmedAt: string | null;
  visit: DbTransaction["visit"];
  membership: DbTransaction["membership"];
};

type FinanceNotice = { tone: "success" | "error"; text: string } | null;

const transactionTone: Record<ListItem["type"], BadgeTone> = {
  Membership: "income",
  Visit: "visit",
  Pengeluaran: "expense",
};

function monthKey(d: Date | string | null) {
  if (!d) return "";
  return typeof d === "string" ? d.slice(0, 7) : d.toISOString().slice(0, 7);
}

function SignedRupiah({ value }: { value: number }) {
  return <span className="tabular-nums">{formatRupiahSigned(value)}</span>;
}

function detailedRupiah(value: number) {
  return `Rp. ${formatNumber(Math.abs(Math.round(value)))}`;
}

function formatTimeId(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function FccFinancePage() {
  const [range, setRange] = useState<"all" | "this-month">("this-month");
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const [items, setItems] = useState<ListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [pageNotice, setPageNotice] = useState<FinanceNotice>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // forms
  const [incomeType, setIncomeType] = useState<"Membership" | "Visit">("Membership");
  const [incomeNominal, setIncomeNominal] = useState("");
  const [incomeNote, setIncomeNote] = useState("");
  const [incomeNotice, setIncomeNotice] = useState<FinanceNotice>(null);
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [savingIncome, setSavingIncome] = useState(false);

  const [expenseCategory, setExpenseCategory] = useState("Sewa tempat");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseNominal, setExpenseNominal] = useState("");
  const [expenseNote, setExpenseNote] = useState("");
  const [expenseProof, setExpenseProof] = useState<File | null>(null);
  const [expenseNotice, setExpenseNotice] = useState<FinanceNotice>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);

  const [detail, setDetail] = useState<ListItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<DbTransaction[]>(`/api/admin/transactions`),
      apiGet<DbExpense[]>(`/api/admin/expenses`),
    ])
      .then(([txs, exps]) => {
        if (!active) return;
        const list: ListItem[] = [
          ...txs
            .filter((t) => t.status === "PAID")
            .map(
              (t): ListItem => ({
                id: t.id,
                date: t.confirmedAt ? monthKey(t.confirmedAt) : "",
                type: t.type === "MEMBERSHIP" ? "Membership" : "Visit",
                description: t.category,
                amount: t.amount,
                admin: "—",
                proof: null,
                confirmedAt: t.confirmedAt,
                visit: t.visit,
                membership: t.membership,
              }),
            ),
          ...exps.map(
            (e): ListItem => ({
              id: e.id,
              date: monthKey(e.date),
              type: "Pengeluaran",
              description: e.category,
              amount: -e.amount,
              admin: e.admin?.name ?? "—",
              proof: e.proof,
              confirmedAt: null,
              visit: null,
              membership: null,
            }),
          ),
        ];
        setItems(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat data keuangan.");
        }
      })
      .finally(() => {
        if (active) {
          setNow(new Date());
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const thisMonth = now ? monthKey(now) : "";
  const prevMonth = now ? monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))) : "";

  const filtered = useMemo(() => {
    return items.filter((i) => (range === "all" || i.date === thisMonth) && (filter === "all" || (filter === "in" ? i.amount > 0 : i.amount < 0)));
  }, [items, range, filter, thisMonth]);

  const incomeTotal = filtered.filter((i) => i.amount > 0).reduce((s, i) => s + i.amount, 0);
  const expenseTotal = filtered.filter((i) => i.amount < 0).reduce((s, i) => s + i.amount, 0);
  const net = incomeTotal + expenseTotal;

  const prevIncome = items.filter((i) => i.date === prevMonth && i.amount > 0).reduce((s, i) => s + i.amount, 0);
  const changePct = (cur: number, prev: number) =>
    prev === 0 ?
      cur === 0 ?
        0
      : 100
    : Math.round(((cur - prev) / prev) * 100);

  // monthly chart last 6 months
  const monthly = useMemo(() => {
    if (!now) return [];
    const out: { label: string; income: number; expense: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = monthKey(m);
      const inc = items.filter((x) => x.date === key && x.amount > 0).reduce((s, x) => s + x.amount, 0);
      const exp = items.filter((x) => x.date === key && x.amount < 0).reduce((s, x) => s + x.amount, 0);
      out.push({ label: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(m), income: inc, expense: -exp });
    }
    return out;
  }, [items, now]);

  if (loading || !now) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <DashboardCard className="min-h-64 animate-pulse">
          <div className="h-40" />
        </DashboardCard>
      </section>
    );
  }

  async function saveIncome() {
    if (savingIncome) return;
    const value = Number(incomeNominal);
    if (!Number.isFinite(value) || value <= 0) {
      setIncomeNotice({ tone: "error", text: "Isi nominal lebih dari nol." });
      return;
    }
    setSavingIncome(true);
    setIncomeNotice(null);
    try {
      await apiPostJson(`/api/admin/transactions`, {
        type: incomeType === "Membership" ? "MEMBERSHIP" : "VISIT",
        amount: value,
        note: incomeNote.trim(),
      });
      setIncomeNominal("");
      setIncomeNote("");
      setIncomeOpen(false);
      setPageNotice({ tone: "success", text: "Pemasukan dicatat." });
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setIncomeNotice({ tone: "error", text: err instanceof Error ? err.message : "Gagal mencatat pemasukan." });
    } finally {
      setSavingIncome(false);
    }
  }

  async function saveExpense() {
    if (savingExpense) return;
    const value = Number(expenseNominal);
    if (!Number.isFinite(value) || value <= 0) {
      setExpenseNotice({ tone: "error", text: "Isi nominal lebih dari nol." });
      return;
    }
    if (!expenseDate) {
      setExpenseNotice({ tone: "error", text: "Tanggal wajib diisi." });
      return;
    }
    const form = new FormData();
    form.append("date", expenseDate);
    form.append("category", expenseCategory);
    form.append("description", expenseNote.trim() || expenseCategory);
    form.append("amount", String(value));
    if (expenseProof) form.append("proof", expenseProof);
    setSavingExpense(true);
    setExpenseNotice(null);
    try {
      await apiPostForm(`/api/admin/expenses`, form);
      setExpenseNominal("");
      setExpenseNote("");
      setExpenseProof(null);
      setExpenseOpen(false);
      setPageNotice({ tone: "success", text: "Pengeluaran dicatat." });
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setExpenseNotice({ tone: "error", text: err instanceof Error ? err.message : "Gagal mencatat pengeluaran." });
    } finally {
      setSavingExpense(false);
    }
  }

  const proofUrl = (id: string, proof: string | null) => (proof ? `/api/admin/expenses/${id}/proof` : null);

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader title="Keuangan" subtitle="Pemasukan membership dan visit, pengeluaran, dan cashflow bersih" />

      {pageNotice ?
        <Notice tone={pageNotice.tone}>{pageNotice.text}</Notice>
      : null}

      {error ?
        <DashboardCard>
          <Notice tone="error">{error}</Notice>
          <Button
            type="button"
            variant="outline"
            className="mt-3 h-10 rounded-full border-border bg-card px-4 text-xs font-medium"
            onClick={() => {
              setLoading(true);
              setError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Coba lagi
          </Button>
        </DashboardCard>
      : null}

      <div className="grid gap-3 lg:grid-cols-3">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-0 shadow-fcc lg:col-span-2">
          <div className="grid grid-cols-2">
            <div className="flex min-w-0 flex-col p-4 sm:p-5 lg:p-6">
              <p className="text-sm text-muted-foreground">Uang masuk</p>
              <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums sm:text-xl md:text-2xl lg:text-3xl">
                {detailedRupiah(incomeTotal)}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-fcc-positive sm:mt-3 sm:text-xs">
                <ArrowUpRight className="size-3.5 shrink-0" />
                <CountUp to={changePct(incomeTotal, prevIncome)} />% dari bulan lalu
              </p>
              <div className="mt-auto pt-4">
                <Button type="button" variant="outline" aria-label="Tambah nominal pemasukan" onClick={() => setIncomeOpen(true)} className="h-11 w-full rounded-full border-border bg-white px-2.5 text-xs font-medium sm:px-4 sm:text-sm">
                  <Plus className="size-4" /> <span className="sm:hidden">Tambah</span> <span className="hidden sm:inline">Tambah pemasukan</span>
                </Button>
              </div>
            </div>
            <div className="flex min-w-0 flex-col border-l border-border/60 p-4 sm:p-5 lg:p-6">
              <p className="text-sm text-muted-foreground">Uang keluar</p>
              <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums sm:text-xl md:text-2xl lg:text-3xl">
                {detailedRupiah(expenseTotal)}
              </p>
              <p className="mt-2 text-[10px] leading-tight text-muted-foreground sm:mt-3 sm:text-xs">Sewa, listrik, peralatan, pelatih, lainnya</p>
              <div className="mt-auto pt-4">
                <Button type="button" variant="outline" aria-label="Tambah nominal pengeluaran" onClick={() => setExpenseOpen(true)} className="h-11 w-full rounded-full border-border bg-white px-2.5 text-xs font-medium sm:px-4 sm:text-sm">
                  <Plus className="size-4" /> <span className="sm:hidden">Tambah</span> <span className="hidden sm:inline">Tambah pengeluaran</span>
                </Button>
              </div>
            </div>
          </div>
        </DashboardCard>

        <article className="grid min-w-0 gap-2 rounded-[1.75rem] bg-[#191c22] p-5 text-white shadow-fcc md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6 md:p-6 lg:grid-cols-1 lg:items-start lg:gap-0">
          <p className="text-sm text-white/70">Cashflow bersih</p>
          <p className="text-2xl font-medium tracking-tight tabular-nums md:col-start-2 md:row-start-1 md:row-span-2 md:self-center lg:col-start-1 lg:row-start-2 lg:row-span-1 lg:mt-2 lg:self-auto lg:text-3xl xl:text-4xl">
            {detailedRupiah(net)}
          </p>
          <p className="text-xs text-white/60 md:col-start-1 md:row-start-2 lg:col-start-1 lg:row-start-3 lg:mt-3">Pemasukan terkonfirmasi dikurangi pengeluaran</p>
        </article>
      </div>

      <div className="min-w-0">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-medium">Uang masuk, keluar, dan keuntungan bersih</h3>
              <p className="mt-1 text-sm text-muted-foreground">{range === "all" ? "Enam bulan terakhir" : "Bulan ini"}</p>
            </div>
            <SegmentedPills
              label="Periode uang masuk dan keluar"
              value={range}
              onChange={setRange}
              options={[
                { value: "all", label: "Semua bulan" },
                { value: "this-month", label: "Bulan ini" },
              ]}
            />
          </div>
          <div className="mt-2">
            <MoneyLineChart data={monthly} showNet />
          </div>
          <div className="mt-4 flex min-w-0 flex-wrap items-center justify-center gap-5">
            <ChartLegendItem color="var(--fcc-income)" label="Uang masuk" />
            <ChartLegendItem color="var(--fcc-expense)" label="Uang keluar" />
            <ChartLegendItem color="var(--fcc-muaythai)" label="Keuntungan bersih" />
          </div>
        </DashboardCard>
      </div>

      <div className="min-w-0">
        <DashboardCard className="min-w-0 self-start rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-medium">Riwayat transaksi</h3>
            <div className="flex rounded-full bg-foreground/[0.04] p-1">
              {[
                ...([
                  { id: "all", label: "Semua" },
                  { id: "in", label: "Masuk" },
                  { id: "out", label: "Keluar" },
                ] as const),
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                  className={cn("h-8 rounded-full px-4 text-xs font-medium transition-colors", filter === option.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="mt-4 grid gap-2.5">
            {filtered.length > 0 ?
              filtered.map((transaction) => (
                <li key={transaction.id} className="min-w-0 rounded-lg border border-border/60 bg-white p-3.5 sm:flex sm:items-center sm:justify-between sm:gap-3">
                  <div className="min-w-0 sm:flex-1">
                    <p className="break-words text-sm font-medium leading-snug sm:truncate">{transaction.description}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Badge tone={transactionTone[transaction.type]} className="shrink-0">
                        {transaction.type}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {transaction.date} · Admin {transaction.admin}
                      </p>
                      {transaction.proof ?
                        <span className="text-xs text-muted-foreground">· bukti tersedia</span>
                      : null}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 sm:mt-0 sm:shrink-0 sm:justify-end">
                    <p className={cn("whitespace-nowrap text-base font-semibold tracking-tight sm:text-sm", transaction.amount >= 0 ? "text-fcc-positive" : "text-fcc-negative")}>
                      <SignedRupiah value={transaction.amount} />
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Lihat detail ${transaction.description}`}
                      title="Lihat detail transaksi"
                      onClick={() => {
                        setDetail(transaction);
                        setDetailOpen(true);
                      }}
                      className="size-9 shrink-0 rounded-full border-border bg-white">
                      <Eye className="size-4" />
                    </Button>
                  </div>
                </li>
              ))
            : <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">Tidak ada transaksi.</div>}
          </ul>
        </DashboardCard>
      </div>

      <Sheet open={incomeOpen} onOpenChange={setIncomeOpen}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5">
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">Catat pemasukan</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Pemasukan baru · nominal diisi Admin</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            <Field label="Jenis pemasukan">
              <SelectField
                value={incomeType}
                onChange={(value) => {
                  if (value === "Membership" || value === "Visit") setIncomeType(value);
                }}
                label="Jenis pemasukan"
                options={[
                  { value: "Membership", label: "Membership" },
                  { value: "Visit", label: "Visit" },
                ]}
              />
            </Field>
            <Field label="Nominal (Rp)">
              <input type="number" min={1} value={incomeNominal} onChange={(e) => setIncomeNominal(e.target.value)} placeholder="Contoh: 350000" className={fieldClassName} />
            </Field>
            <Field label="Catatan">
              <input value={incomeNote} onChange={(e) => setIncomeNote(e.target.value)} placeholder="Contoh: perpanjangan Andi Pratama" className={fieldClassName} />
            </Field>
            <Button type="button" disabled={savingIncome || Number(incomeNominal) <= 0} className="h-12 w-full rounded-full text-sm font-medium" onClick={saveIncome}>
              {savingIncome ? "Menyimpan..." : "Simpan pemasukan"}
            </Button>
            {incomeNotice ?
              <Notice tone={incomeNotice.tone}>{incomeNotice.text}</Notice>
            : null}
            <p className="text-xs text-muted-foreground">Isi nominal lebih dari nol untuk menyimpan.</p>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={expenseOpen} onOpenChange={setExpenseOpen}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5">
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">Catat pengeluaran</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Pengeluaran baru · bukti opsional (JPG/PNG/WebP/PDF, maks 2 MB)</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            <Field label="Kategori">
              <SelectField value={expenseCategory} onChange={setExpenseCategory} label="Kategori pengeluaran" options={["Sewa tempat", "Listrik dan air", "Peralatan", "Pelatih", "Lainnya"].map((item) => ({ value: item, label: item }))} />
            </Field>
            <Field label="Tanggal">
              <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} className={fieldClassName} />
            </Field>
            <Field label="Nominal (Rp)">
              <input type="number" min={1} value={expenseNominal} onChange={(e) => setExpenseNominal(e.target.value)} placeholder="Contoh: 1500000" className={fieldClassName} />
            </Field>
            <Field label="Catatan">
              <input value={expenseNote} onChange={(e) => setExpenseNote(e.target.value)} placeholder="Contoh: ganti sarung tinju" className={fieldClassName} />
            </Field>
            <Field label="Bukti">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setExpenseProof(f);
                }}
                className={fieldClassName}
              />
            </Field>
            <Button type="button" disabled={savingExpense || Number(expenseNominal) <= 0 || !expenseDate} className="h-12 w-full rounded-full text-sm font-medium" onClick={saveExpense}>
              {savingExpense ? "Menyimpan..." : "Simpan pengeluaran"}
            </Button>
            {expenseNotice ?
              <Notice tone={expenseNotice.tone}>{expenseNotice.text}</Notice>
            : null}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={detailOpen}
        onOpenChange={(open) => {
          setDetailOpen(open);
          if (!open) setDetail(null);
        }}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5">
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">Detail transaksi</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Data dari database</SheetDescription>
          </SheetHeader>
          {detail ?
            <div className="mt-4 space-y-3">
              <div className="rounded-[1.5rem] border border-border/60 bg-[#f8f9fc] p-4 text-center">
                <Badge tone={transactionTone[detail.type]}>{detail.type}</Badge>
                <p className={cn("mt-3 text-2xl font-semibold tracking-tight", detail.amount >= 0 ? "text-fcc-positive" : "text-fcc-negative")}>
                  <SignedRupiah value={detail.amount} />
                </p>
              </div>
              <dl className="divide-y divide-border/60 rounded-[1.5rem] border border-border/60 px-4 text-sm">
                {detail.visit ?
                  <>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Tipe kunjungan</dt>
                      <dd className="text-right font-medium">
                        {detail.visit.groupCount != null ? `Grup (${detail.visit.groupCount} orang)` : "Visit sendiri"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">{detail.visit.groupCount != null ? "Nama Group" : "Nama"}</dt>
                      <dd className="text-right font-medium">{detail.visit.name}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Kelas</dt>
                      <dd className="text-right font-medium">{detail.visit.class.jenis}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Kategori</dt>
                      <dd className="text-right font-medium">{categoryLabel(detail.visit.category)}</dd>
                    </div>
                  </>
                : null}
                {detail.membership ?
                  <>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Nama Member</dt>
                      <dd className="text-right font-medium">{detail.membership.memberName}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Kelas</dt>
                      <dd className="text-right font-medium">{detail.membership.class.jenis}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-muted-foreground">Kategori</dt>
                      <dd className="text-right font-medium">{categoryLabel(detail.membership.category)}</dd>
                    </div>
                  </>
                : null}
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Tanggal</dt>
                  <dd className="text-right font-medium">
                    {detail.confirmedAt ? formatDateLongId(new Date(detail.confirmedAt)) : detail.date}
                  </dd>
                </div>
                {detail.confirmedAt ?
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-muted-foreground">Waktu transaksi</dt>
                    <dd className="text-right font-medium">{formatTimeId(detail.confirmedAt)}</dd>
                  </div>
                : null}
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Jenis</dt>
                  <dd>
                    <Badge tone={transactionTone[detail.type]}>{detail.type}</Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Nominal</dt>
                  <dd className={cn("text-right font-medium", detail.amount >= 0 ? "text-fcc-positive" : "text-fcc-negative")}>
                    <SignedRupiah value={detail.amount} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Admin</dt>
                  <dd className="text-right font-medium">{detail.admin}</dd>
                </div>
                {detail.proof ?
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-muted-foreground">Bukti</dt>
                    <dd className="text-right font-medium">
                      <a href={proofUrl(detail.id, detail.proof) ?? undefined} target="_blank" rel="noopener noreferrer" className="text-fcc-muaythai underline underline-offset-4">
                        Lihat bukti
                      </a>
                    </dd>
                  </div>
                : null}
              </dl>
            </div>
          : null}
        </SheetContent>
      </Sheet>

      <PageBottomSpace />
    </section>
  );
}
