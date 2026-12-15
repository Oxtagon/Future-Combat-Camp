"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { incomeSources, moneyThisMonth } from "@/lib/data/dashboard";
import {
  expenseCategories,
  financeMonthly,
  financeSummary,
  transactions,
  type TransactionRecord,
  type TransactionType,
} from "@/lib/data/finance";
import { formatRupiah, formatRupiahSigned } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MoneyLineChart } from "./charts";
import { Badge, DashboardCard, SegmentedPills, type BadgeTone } from "./ui";
import {
  ChartLegendItem,
  ExportButton,
  Field,
  Notice,
  PageBottomSpace,
  PageHeader,
  SelectField,
  fieldClassName,
} from "./page-ui";

type TransactionFilter = "all" | "in" | "out";

const filterOptions: { id: TransactionFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "in", label: "Masuk" },
  { id: "out", label: "Keluar" },
];

const incomeBarStyles = {
  "membership-general": "bg-fcc-membership-general",
  "membership-student": "bg-fcc-membership-student",
  "visit-general": "bg-fcc-visit-general",
  "visit-student": "bg-fcc-visit-student",
} as const;

const transactionTone: Record<TransactionType, BadgeTone> = {
  Membership: "income",
  Visit: "visit",
  Pengeluaran: "ending",
};

export function FccFinancePage() {
  const [transactionsList, setTransactionsList] =
    useState<TransactionRecord[]>(transactions);
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [range, setRange] = useState<"all" | "this-month">("all");
  const [category, setCategory] =
    useState<(typeof expenseCategories)[number]>("Sewa tempat");
  const [nominal, setNominal] = useState("");
  const [note, setNote] = useState("");
  const [expenseNotice, setExpenseNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);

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

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Keuangan"
        subtitle="Pemasukan membership dan visit, pengeluaran, dan cashflow bersih · November 2026 · data contoh"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              aria-label="Catat pengeluaran"
              title="Catat pengeluaran"
              onClick={() => setExpenseOpen(true)}
              className="size-12 rounded-full border-border bg-white"
            >
              <NotebookPen className="size-4" />
            </Button>
            <ExportButton label="Unduh laporan" />
          </div>
        }
      />

      <div className="grid gap-3 md:grid-cols-3">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <p className="text-sm text-muted-foreground">Uang masuk</p>
          <p className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl lg:text-3xl">
            {formatRupiah(financeSummary.income)}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-fcc-positive sm:mt-3 sm:text-xs">
            <ArrowUpRight className="size-3.5" />
            {financeSummary.incomeChange}% dari Oktober
          </p>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <p className="text-sm text-muted-foreground">Uang keluar</p>
          <p className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl lg:text-3xl">
            {formatRupiah(financeSummary.expense)}
          </p>
          <p className="mt-2 text-[10px] leading-tight text-muted-foreground sm:mt-3 sm:text-xs">
            Sewa, listrik, peralatan, pelatih (contoh)
          </p>
        </DashboardCard>

        <article className="min-w-0 rounded-[1.75rem] bg-[#191c22] p-5 text-white shadow-fcc md:p-6">
          <p className="text-sm text-white/70">Cashflow bersih</p>
          <p className="mt-2 text-3xl font-medium tracking-tight md:text-4xl">
            {formatRupiah(financeSummary.net)}
          </p>
          <p className="mt-3 text-xs text-white/60">
            Pemasukan terkonfirmasi dikurangi pengeluaran
          </p>
        </article>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-medium">
                Uang masuk, keluar, dan keuntungan bersih
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {range === "all" ? "Juni–November 2026" : "November 2026"}
              </p>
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
            <MoneyLineChart
              data={range === "all" ? financeMonthly : moneyThisMonth}
              showNet
            />
          </div>
          <div className="mt-4 flex min-w-0 flex-wrap items-center justify-center gap-5">
            <ChartLegendItem color="var(--fcc-income)" label="Uang masuk" />
            <ChartLegendItem color="var(--fcc-expense)" label="Uang keluar" />
            <ChartLegendItem
              color="var(--fcc-muaythai)"
              label="Keuntungan bersih"
            />
          </div>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <h3 className="text-xl font-medium">Pemasukan per sumber</h3>
          <p className="mt-1 text-sm text-muted-foreground">November 2026</p>

          <div className="mt-4 space-y-3">
            {incomeSources.map((source) => {
              const percent = Math.round(
                (source.amount / financeSummary.income) * 100,
              );

              return (
                <div key={source.id}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{source.label}</span>
                    <span className="font-semibold text-muted-foreground">
                      {formatRupiah(source.amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-6 overflow-hidden rounded-full bg-foreground/[0.06]">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        incomeBarStyles[source.tone],
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </DashboardCard>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[0.65fr_1.35fr]">
        <DashboardCard className="min-w-0 self-start rounded-[1.75rem] border-0 p-5 shadow-fcc md:p-6">
          <h3 className="text-xl font-medium">Catat pengeluaran</h3>

          <div className="mt-4 space-y-3">
            <Field label="Kategori">
              <SelectField
                value={category}
                onChange={(value) =>
                  setCategory(value as (typeof expenseCategories)[number])
                }
                label="Kategori pengeluaran"
              >
                {expenseCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </SelectField>
            </Field>

            <Field label="Nominal (Rp)">
              <input
                type="number"
                min={1}
                value={nominal}
                onChange={(event) => setNominal(event.target.value)}
                placeholder="Contoh: 1500000"
                className={fieldClassName}
              />
            </Field>

            <Field label="Catatan">
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Contoh: ganti sarung tinju"
                className={fieldClassName}
              />
            </Field>

            <Button
              type="button"
              disabled={!canSaveExpense}
              className="h-12 w-full rounded-full text-sm font-medium"
              onClick={saveExpense}
            >
              Simpan pengeluaran
            </Button>

            {expenseNotice ? (
              <Notice tone={expenseNotice.tone}>{expenseNotice.text}</Notice>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Isi nominal lebih dari nol untuk menyimpan.
            </p>
          </div>
        </DashboardCard>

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
                  className={cn(
                    "h-8 rounded-full px-4 text-xs font-medium transition-colors",
                    filter === option.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border/60 text-xs text-muted-foreground">
                <th className="pb-3 pr-3 font-medium">Tanggal</th>
                <th className="pb-3 pr-3 font-medium">Jenis</th>
                <th className="pb-3 pr-3 font-medium">Keterangan</th>
                <th className="pb-3 pr-3 text-right font-medium">Nominal</th>
                <th className="pb-3 text-right font-medium">Admin</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="border-b border-border/40 last:border-0"
                >
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {transaction.date}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={transactionTone[transaction.type]}>
                      {transaction.type}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-3">{transaction.description}</td>
                  <td
                    className={cn(
                      "py-2.5 pr-3 text-right font-medium",
                      transaction.amount >= 0
                        ? "text-fcc-positive"
                        : "text-fcc-negative",
                    )}
                  >
                    {formatRupiahSigned(transaction.amount)}
                  </td>
                  <td className="py-2.5 text-right text-muted-foreground">
                    {transaction.admin}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Menampilkan {filteredTransactions.length} transaksi terbaru. Hanya
          pembayaran yang sudah dikonfirmasi admin masuk ke pemasukan.
        </p>
      </DashboardCard>
      </div>

      <Sheet open={expenseOpen} onOpenChange={setExpenseOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto w-full max-w-[480px] rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5"
        >
          <SheetHeader className="gap-0 p-0">
            <SheetTitle className="text-xl font-medium">
              Catat pengeluaran
            </SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">
              Pengeluaran baru · data contoh
            </SheetDescription>
          </SheetHeader>

          <div className="mt-4 space-y-3">
            <Field label="Kategori">
              <SelectField
                value={category}
                onChange={(value) =>
                  setCategory(value as (typeof expenseCategories)[number])
                }
                label="Kategori pengeluaran"
              >
                {expenseCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </SelectField>
            </Field>

            <Field label="Nominal (Rp)">
              <input
                type="number"
                min={1}
                value={nominal}
                onChange={(event) => setNominal(event.target.value)}
                placeholder="Contoh: 1500000"
                className={fieldClassName}
              />
            </Field>

            <Field label="Catatan">
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Contoh: ganti sarung tinju"
                className={fieldClassName}
              />
            </Field>

            <Button
              type="button"
              disabled={!canSaveExpense}
              className="h-12 w-full rounded-full text-sm font-medium"
              onClick={saveExpense}
            >
              Simpan pengeluaran
            </Button>

            {expenseNotice ? (
              <Notice tone={expenseNotice.tone}>{expenseNotice.text}</Notice>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Isi nominal lebih dari nol untuk menyimpan.
            </p>
          </div>
        </SheetContent>
      </Sheet>

      <PageBottomSpace />
    </section>
  );
}


