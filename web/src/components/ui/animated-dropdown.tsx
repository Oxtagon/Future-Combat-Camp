"use client";

// Adapted from Chetan Verma's Dropdown Menu on 21st.dev (MIT).
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AnimatedDropdownOption = {
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

export function AnimatedDropdown({
  id,
  value,
  options,
  placeholder,
  onChange,
  leadingIcon: LeadingIcon,
  disabled,
  triggerClassName,
  menuClassName,
  iconOnlyWhenEmpty,
  iconOnly: forceIconOnly,
  ariaLabel,
  emptyValue,
}: {
  id?: string;
  value: string;
  options: AnimatedDropdownOption[];
  placeholder: ReactNode;
  onChange: (value: string) => void;
  leadingIcon?: LucideIcon;
  disabled?: boolean;
  triggerClassName?: string;
  menuClassName?: string;
  iconOnlyWhenEmpty?: boolean;
  iconOnly?: boolean;
  ariaLabel?: string;
  emptyValue?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const isUnselected = emptyValue !== undefined ? value === emptyValue : !value;
  const selected = isUnselected
    ? undefined
    : options.find((option) => option.value === value);
  const selectedLabel = selected?.label ?? placeholder;
  const iconOnly = Boolean(forceIconOnly) || Boolean(iconOnlyWhenEmpty && isUnselected);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className={cn("relative", open && "z-30")}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel ?? (iconOnly ? "Filter" : undefined)}
        className={cn(
          "group relative flex h-[41px] items-center gap-1 rounded-full text-left outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          iconOnly
            ? "w-12 justify-center px-0"
            : cn("w-full pr-11", LeadingIcon ? "pl-10" : "pl-4"),
          "aria-expanded:border-white aria-expanded:ring-2 aria-expanded:ring-white/45",
          triggerClassName,
        )}>
        {LeadingIcon ?
          <LeadingIcon
            className={cn(
              "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-[#6f697c]",
              iconOnly ? "left-1/2 -translate-x-1/2" : "left-3.5",
            )}
          />
        : null}
        {iconOnly ? null : (
          <>
            <span className={cn("min-w-0 flex-1 truncate", !selected && "font-medium text-[#716b7f]")}>{selectedLabel}</span>
            <span className="pointer-events-none absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center  text-[#4d465d]">
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3, ease: "easeInOut" }}>
                <ChevronDown className="size-4" />
              </motion.span>
            </span>
          </>
        )}
      </button>

      <AnimatePresence>
        {open ?
          <motion.div
            id={menuId}
            role="listbox"
            aria-labelledby={id}
            initial={{ opacity: 0, y: -6, scale: 0.96, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, scale: 0.96, filter: "blur(10px)" }}
            transition={{ duration: 0.3, ease: "circOut" }}
            className={cn("absolute left-0 right-0 top-[calc(100%+8px)] z-50 flex min-w-44 flex-col gap-1 rounded-xl border border-white/75 bg-[linear-gradient(180deg,rgba(255,255,255,0.52),rgba(214,224,205,0.30))] p-1 shadow-[0_6px_18px_rgba(26,20,54,0.06)] backdrop-blur-md", menuClassName)}>
            {options.map((option, index) => {
              const isSelected = option.value === value;

              return (
                <motion.button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  initial={{ opacity: 0, y: -4, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(6px)" }}
                  transition={{ duration: 0.25, delay: index * 0.05 }}
                  whileHover={{ backgroundColor: "rgba(255,255,255,0.5)" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-1 rounded-lg px-2.5 py-2.5 text-left text-[13px] font-semibold text-[#211c32] outline-none transition-colors hover:bg-white/50 focus-visible:bg-white/50 focus-visible:text-[#211c32] disabled:cursor-not-allowed disabled:opacity-40",
                  )}>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected ?
                    <Check className="size-4 shrink-0 text-[#2046e9]" />
                  : null}
                </motion.button>
              );
            })}
          </motion.div>
        : null}
      </AnimatePresence>
    </div>
  );
}
