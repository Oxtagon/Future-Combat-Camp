"use client";

import Image from "next/image";
import Link from "next/link";
import { Children, isValidElement, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, Eye, EyeOff, X, type LucideIcon } from "lucide-react";
import { AnimatedDropdown, type AnimatedDropdownOption } from "@/components/ui/animated-dropdown";
import { DateWheelPicker } from "@/components/ui/date-wheel-picker";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-[41px] w-full rounded-full border border-white/75 bg-[linear-gradient(180deg,rgba(255,255,255,0.52),rgba(214,224,205,0.30))] px-4 text-[13px] font-semibold text-[#211c32] shadow-[inset_0_1px_0_rgba(255,255,255,0.60),0_6px_18px_rgba(26,20,54,0.06)] outline-none backdrop-blur-md placeholder:font-medium placeholder:text-[#716b7f] focus:border-white focus:ring-2 focus:ring-white/45";

export function PublicFormPage({
  title,
  titleTone = "violet",
  children,
  className,
  cardClassName,
  topClassName = "mt-[62px]",
  backHref,
}: {
  title?: string;
  titleTone?: "violet" | "gold";
  children: ReactNode;
  className?: string;
  cardClassName?: string;
  topClassName?: string;
  backHref?: string;
}) {
  return (
    <main className={cn("flex min-h-svh flex-col px-2.5 pb-8", className)}>
      <header className="relative flex shrink-0 justify-center pt-[25px]">
        {backHref ?
          <Link
            href={backHref}
            aria-label="Kembali"
            className="absolute left-4 top-[25px] flex size-10 items-center justify-center rounded-full border border-white/35 bg-white/15 text-white shadow-[0_8px_20px_rgba(13,9,30,0.18)] backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <ArrowLeft className="size-5" />
          </Link>
        : null}
        <Image src="/brand/future-combat-camp.png" alt="Future Combat Camp" width={97} height={64} priority className="h-auto w-[97px] select-none" />
      </header>

      <section
        className={cn(
          "relative mx-auto w-full rounded-[2.35rem] border border-white/55 bg-[linear-gradient(160deg,rgba(231,241,224,0.42)_0%,rgba(222,223,215,0.33)_42%,rgba(166,145,219,0.35)_100%)] px-[22px] pb-6 pt-[18px] shadow-[0_30px_60px_rgba(15,12,40,0.28),inset_0_1px_0_rgba(255,255,255,0.68)] backdrop-blur-[10px]",
          topClassName,
          cardClassName,
        )}>
        {title ?
          <h1 className={cn("mx-auto mb-4 w-fit text-center text-[28px] font-black leading-8 tracking-[-0.045em]", titleTone === "gold" ? "text-[#f5d967]" : "text-white")}>{title}</h1>
        : null}

        {children}
      </section>
    </main>
  );
}

export function PublicField({ label, htmlFor, required, children, className }: { label: string; htmlFor?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={htmlFor} className="mb-[5px] block pl-2 text-[12px] font-extrabold leading-4 text-white">
        {label}
        {required ?
          <span className="text-[#ff3942]">*</span>
        : null}
      </label>
      {children}
    </div>
  );
}

export function PublicInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function PublicPasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input type={visible ? "text" : "password"} className={cn(fieldClass, "pr-11", className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        onMouseDown={(event) => event.preventDefault()}
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center text-[#4d465d] transition-colors  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
        {visible ?
          <EyeOff className="size-4" />
        : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function getSelectOptions(children: ReactNode): AnimatedDropdownOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string | number;
        disabled?: boolean;
        children?: ReactNode;
      }>(child) ||
      child.props.value === undefined
    ) {
      return [];
    }

    return [
      {
        value: String(child.props.value),
        label: child.props.children ?? "",
        disabled: child.props.disabled,
      },
    ];
  });
}

export function PublicSelect({
  className,
  leadingIcon: LeadingIcon,
  children,
  defaultValue = "",
  onChange,
  id,
  name,
  required,
  disabled,
}: {
  className?: string;
  leadingIcon?: LucideIcon;
  children: ReactNode;
  defaultValue?: string;
  onChange?: (value: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const options = getSelectOptions(children);
  const placeholder = options.find((option) => option.value === "")?.label ?? "Pilih";
  const menuOptions = options.filter((option) => option.value !== "");
  const [selected, setSelected] = useState(defaultValue);

  const handleChange = (nextValue: string) => {
    setSelected(nextValue);
    onChange?.(nextValue);
  };

  return (
    <div className="relative">
      <select
        name={name}
        required={required}
        disabled={disabled}
        value={selected}
        onChange={(event) => handleChange(event.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0">
        {children}
      </select>

      <AnimatedDropdown
        id={id}
        value={selected}
        options={menuOptions}
        placeholder={placeholder}
        onChange={handleChange}
        leadingIcon={LeadingIcon}
        disabled={disabled}
        triggerClassName={cn(fieldClass, "flex cursor-pointer items-center gap-2 bg-none bg-transparent text-left", className)}
      />
    </div>
  );
}

function parseDateValue(value: string): Date | null {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

function formatDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(value: string): string {
  const date = parseDateValue(value);
  return date ?
      date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Pilih Tanggal";
}

export function PublicDateField({ id, value, onChange, className, description = "Geser roda untuk memilih tanggal lahir" }: { id: string; value: string; onChange: (value: string) => void; className?: string; description?: string }) {
  const [open, setOpen] = useState(false);
  const [draftDate, setDraftDate] = useState<Date | undefined>(() => parseDateValue(value) ?? undefined);
  const label = formatDateLabel(value);

  const openPicker = () => {
    setDraftDate(parseDateValue(value) ?? new Date());
    setOpen(true);
  };

  const handleConfirm = () => {
    if (!draftDate) return;
    onChange(formatDateValue(draftDate));
    setOpen(false);
  };

  return (
    <>
      <div className={cn("relative", className)}>
        <button id={id} type="button" onClick={openPicker} aria-haspopup="dialog" aria-expanded={open} className={cn(fieldClass, "flex cursor-pointer items-center gap-2 px-3 text-left", value ? "text-[#211c32]" : "text-[#716b7f]")}>
          <CalendarDays className="size-4 shrink-0 text-[#6f697c]" />
          <span className="min-w-0 truncate">{label}</span>
        </button>
        <input type="date" required tabIndex={-1} aria-hidden="true" value={value} onChange={(event) => onChange(event.target.value)} className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" showCloseButton={false} className="mx-auto max-w-[480px] rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]">
          <SheetHeader className="gap-0 p-0">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#c8d4e8]" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-extrabold tracking-tight">Pilih Tanggal</SheetTitle>
                <SheetDescription className="mt-1 text-sm text-[#6d7994]">{description}</SheetDescription>
              </div>
              <SheetClose render={<button type="button" aria-label="Tutup pemilih tanggal" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]" />}>
                <X className="size-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="mt-4 flex justify-center">
            <DateWheelPicker value={draftDate} onChange={setDraftDate} locale="id-ID" size="md" />
          </div>

          <div className="mt-4 flex gap-2.5">
            <SheetClose render={<button type="button" className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#eef3ff] text-sm font-bold text-[#2046e9]" />}>Batal</SheetClose>
            <button type="button" onClick={handleConfirm} className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#2046e9] text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,70,233,0.24)]">
              Simpan
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function PublicSubmitButton({ children, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      className={cn(
        "mt-4 flex h-[50px] w-full items-center justify-center rounded-full bg-white  text-[19px] font-semibold tracking-[-0.02em] text-black shadow-[0_12px_28px_rgba(15,12,40,0.18)] transition-transform active:scale-[0.99]",
        className,
      )}
      {...props}>
      {children}
    </button>
  );
}
