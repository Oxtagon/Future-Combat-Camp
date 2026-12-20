"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { moneyThisMonth } from "@/lib/data/dashboard";
import { expenseCategories, financeMonthly, financeSummary, transactions, type TransactionRecord, type TransactionType } from "@/lib/data/finance";
import { cn } from "@/lib/utils";
import { MoneyLineChart } from "./charts";
import { Badge, DashboardCard, SegmentedPills, type BadgeTone } from "./ui";
import { ChartLegendItem, Field, Notice, PageBottomSpace, PageHeader, SelectField, fieldClassName } from "./page-ui";

type TransactionFilter = "all" | "in" | "out";

const filterOptions: { id: TransactionFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "in", label: "Masuk" },
  { id: "out", label: "Keluar" },
];

const incomeTypes = ["Membership", "Visit"] as const;
type IncomeType = (typeof incomeTypes)[number];

function SignedRupiah({ value }: { value: number }) {
  return (
    <span className="tabular-nums">
      {value >= 0 ? "+" : "-"} Rp <CountUp to={Math.abs(value)} separator="." />
    </span>
  );
}

const transactionTone: Record<TransactionType, BadgeTone> = {
  Membership: "income",
  Visit: "visit",
  Pengeluaran: "ending",
};

export function FccFinancePage() {
  const [transactionsList, setTransactionsList] = useState<TransactionRecord[]>(transactions);
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [range, setRange] = useState<"all" | "this-month">("all");
  const [category, setCategory] = useState<(typeof expenseCategories)[number]>("Sewa tempat");
  const [nominal, setNominal] = useState("");
  const [note, setNote] = useState("");
  const [expenseNotice, setExpenseNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [incomeType, setIncomeType] = useState<IncomeType>("Membership");
  const [incomeNominal, setIncomeNominal] = useState("");
  const [incomeNote, setIncomeNote] = useState("");
  const [incomeNotice, setIncomeNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [detailTransaction, setDetailTransaction] = useState<TransactionRecord | null>(null);

  const filteredTransactions = useMemo(() => {
    if (filter === "in") {
      return transactionsList.filter((item) => item.amount > 0);
    }
    if (filter === "out") {
      return transactionsList.filter((item) => item.amount < 0);
    }
    return transactionsList;
  }, [filter, transactionsList]);

  const canSaveExpense = Number(nominal) > 0;
  const canSaveIncome = Number(incomeNominal) > 0;

  function saveExpense() {
    const value = Number(nominal);
    if (!Number.isFinite(value) || value <= 0) {
      setExpenseNotice({
        tone: "error",
        text: "Isi nominal lebih dari nol untuk menyimpan.",
      });
      return;
    }

    setTransactionsList((current) => [
      {
        id: `expense-${Date.now()}`,
        date: "5 Des",
        type: "Pengeluaran",
        description: note.trim() ? `${category}: ${note.trim()}` : category,
        amount: -value,
        admin: "Anda",
      },
      ...current,
    ]);
    setExpenseNotice({
      tone: "success",
      text: "Pengeluaran dicatat (data contoh, belum tersimpan permanen).",
    });
    setNominal("");
    setNote("");
  }

  function saveIncome() {
    const value = Number(incomeNominal);
    if (!Number.isFinite(value) || value <= 0) {
      setIncomeNotice({
        tone: "error",
        text: "Isi nominal lebih dari nol untuk menyimpan.",
      });
      return;
    }

    setTransactionsList((current) => [
      {
        id: `income-${Date.now()}`,
        date: "5 Des",
        type: incomeType,
        description: incomeNote.trim() ? `${incomeType}: ${incomeNote.trim()}` : incomeType,
        amount: value,
        admin: "Anda",
      },
      ...current,
    ]);
    setIncomeNotice({
      tone: "success",
      text: "Pemasukan dicatat (data contoh, belum tersimpan permanen).",
    });
    setIncomeNominal("");
    setIncomeNote("");
  }

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader title="Keuangan" subtitle="Pemasukan membership dan visit, pengeluaran, dan cashflow bersih" />

      <div className="grid gap-3 lg:grid-cols-3">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-0 shadow-fcc lg:col-span-2">
          <div className="grid grid-cols-2">
            <div className="flex min-w-0 flex-col p-4 sm:p-5 lg:p-6">
              <p className="text-sm text-muted-foreground">Uang masuk</p>
              <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums sm:text-xl md:text-2xl lg:text-3xl">
                Rp <CountUp to={financeSummary.income} separator="." />
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-fcc-positive sm:mt-3 sm:text-xs">
                <ArrowUpRight className="size-3.5 shrink-0" />
                <CountUp to={financeSummary.incomeChange} />% dari Oktober
              </p>
              <div className="mt-auto pt-4">
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Tambah nominal pemasukan"
                  title="Tambah nominal pemasukan"
                  onClick={() => setIncomeOpen(true)}
                  className="h-11 w-full rounded-full border-border bg-white px-2.5 text-xs font-medium sm:px-4 sm:text-sm">
                  <Plus className="size-4" />
                  <span className="sm:hidden">Tambah</span>
                  <span className="hidden sm:inline">Tambah pemasukan</span>
                </Button>
              </div>
            </div>

            <div className="flex min-w-0 flex-col border-l border-border/60 p-4 sm:p-5 lg:p-6">
              <p className="text-sm text-muted-foreground">Uang keluar</p>
              <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums sm:text-xl md:text-2xl lg:text-3xl">
                Rp <CountUp to={financeSummary.expense} separator="." />
              </p>
              <p className="mt-2 text-[10px] leading-tight text-muted-foreground sm:mt-3 sm:text-xs">Sewa, listrik, peralatan, pelatih (contoh)</p>
              <div className="mt-auto pt-4">
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Tambah nominal pengeluaran"
                  title="Tambah nominal pengeluaran"
                  onClick={() => setExpenseOpen(true)}
                  className="h-11 w-full rounded-full border-border bg-white px-2.5 text-xs font-medium sm:px-4 sm:text-sm">
                  <Plus className="size-4" />
                  <span className="sm:hidden">Tambah</span>
                  <span className="hidden sm:inline">Tambah pengeluaran</span>
                </Button>
              </div>
            </div>
          </div>
        </DashboardCard>

        <article className="grid min-w-0 gap-2 rounded-[1.75rem] bg-[#191c22] p-5 text-white shadow-fcc md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6 md:p-6 lg:grid-cols-1 lg:items-start lg:gap-0">
          <p className="text-sm text-white/70">Cashflow bersih</p>
          <p className="text-2xl font-medium tracking-tight tabular-nums md:col-start-2 md:row-start-1 md:row-span-2 md:self-center lg:col-start-1 lg:row-start-2 lg:row-span-1 lg:mt-2 lg:self-auto lg:text-3xl xl:text-4xl">
            Rp <CountUp to={financeSummary.net} separator="." />
          </p>
          <p className="text-xs text-white/60 md:col-start-1 md:row-start-2 lg:col-start-1 lg:row-start-3 lg:mt-3">Pemasukan terkonfirmasi dikurangi pengeluaran</p>
        </article>
      </div>

      <div className="min-w-0">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-medium">Uang masuk, keluar, dan keuntungan bersih</h3>
              <p className="mt-1 text-sm text-muted-foreground">{range === "all" ? "Juni–November 2026" : "November 2026"}</p>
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
            <MoneyLineChart data={range === "all" ? financeMonthly : moneyThisMonth} showNet />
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
              {filterOptions.map((option) => (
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
            {filteredTransactions.map((transaction) => (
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
                    aria-label={`Lihat detail transaksi ${transaction.description}`}
                    title="Lihat detail transaksi"
                    onClick={() => setDetailTransaction(transaction)}
                    className="size-9 shrink-0 rounded-full border-border bg-white">
                    <Eye className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </DashboardCard>
      </div>

      <Sheet open={incomeOpen} onOpenChange={setIncomeOpen}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5">
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">Catat pemasukan</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Pemasukan baru · data contoh</SheetDescription>
          </SheetHeader>

          <div className="mt-4 space-y-3">
            <Field label="Jenis pemasukan">
              <SelectField value={incomeType} onChange={(value) => setIncomeType(value as IncomeType)} label="Jenis pemasukan" options={incomeTypes.map((item) => ({ value: item, label: item }))} />
            </Field>

            <Field label="Nominal (Rp)">
              <input type="number" min={1} value={incomeNominal} onChange={(event) => setIncomeNominal(event.target.value)} placeholder="Contoh: 350000" className={fieldClassName} />
            </Field>

            <Field label="Catatan">
              <input value={incomeNote} onChange={(event) => setIncomeNote(event.target.value)} placeholder="Contoh: perpanjangan Andi Pratama" className={fieldClassName} />
            </Field>

            <Button type="button" disabled={!canSaveIncome} className="h-12 w-full rounded-full text-sm font-medium" onClick={saveIncome}>
              Simpan pemasukan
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
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Pengeluaran baru · data contoh</SheetDescription>
          </SheetHeader>

          <div className="mt-4 space-y-3">
            <Field label="Kategori">
              <SelectField value={category} onChange={(value) => setCategory(value as (typeof expenseCategories)[number])} label="Kategori pengeluaran" options={expenseCategories.map((item) => ({ value: item, label: item }))} />
            </Field>

            <Field label="Nominal (Rp)">
              <input type="number" min={1} value={nominal} onChange={(event) => setNominal(event.target.value)} placeholder="Contoh: 1500000" className={fieldClassName} />
            </Field>

            <Field label="Catatan">
              <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: ganti sarung tinju" className={fieldClassName} />
            </Field>

            <Button type="button" disabled={!canSaveExpense} className="h-12 w-full rounded-full text-sm font-medium" onClick={saveExpense}>
              Simpan pengeluaran
            </Button>

            {expenseNotice ?
              <Notice tone={expenseNotice.tone}>{expenseNotice.text}</Notice>
            : null}

            <p className="text-xs text-muted-foreground">Isi nominal lebih dari nol untuk menyimpan.</p>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={detailTransaction !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTransaction(null);
        }}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5">
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">Detail transaksi</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Data contoh transaksi</SheetDescription>
          </SheetHeader>

          {detailTransaction ?
            <div className="mt-4 space-y-3">
              <div className="rounded-[1.5rem] border border-border/60 bg-[#f8f9fc] p-4 text-center">
                <Badge tone={transactionTone[detailTransaction.type]}>{detailTransaction.type}</Badge>
                <p className={cn("mt-3 text-2xl font-semibold tracking-tight", detailTransaction.amount >= 0 ? "text-fcc-positive" : "text-fcc-negative")}>
                  <SignedRupiah value={detailTransaction.amount} />
                </p>
                <p className="mt-1 text-sm">{detailTransaction.description}</p>
              </div>

              <dl className="divide-y divide-border/60 rounded-[1.5rem] border border-border/60 px-4 text-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Tanggal</dt>
                  <dd className="text-right font-medium">{detailTransaction.date}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Jenis</dt>
                  <dd>
                    <Badge tone={transactionTone[detailTransaction.type]}>{detailTransaction.type}</Badge>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Keterangan</dt>
                  <dd className="text-right font-medium">{detailTransaction.description}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Nominal</dt>
                  <dd className={cn("text-right font-medium", detailTransaction.amount >= 0 ? "text-fcc-positive" : "text-fcc-negative")}>
                    <SignedRupiah value={detailTransaction.amount} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-muted-foreground">Admin</dt>
                  <dd className="text-right font-medium">{detailTransaction.admin}</dd>
                </div>
              </dl>
            </div>
          : null}
        </SheetContent>
      </Sheet>

      <PageBottomSpace />
    </section>
  );
}
