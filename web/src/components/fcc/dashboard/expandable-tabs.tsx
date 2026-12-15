"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useOnClickOutside } from "usehooks-ts";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface Tab {
  title: string;
  icon: LucideIcon;
  href?: string;
  type?: never;
  disabled?: boolean;
  hint?: string;
}

export interface Separator {
  type: "separator";
  title?: never;
  icon?: never;
}

export type TabItem = Tab | Separator;

interface ExpandableTabsProps {
  tabs: TabItem[];
  className?: string;
  activeColor?: string;
  defaultSelected?: number | null;
  onChange?: (index: number | null) => void;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  expandLabels?: boolean;
}

const buttonVariants = {
  initial: {
    gap: 0,
    paddingLeft: ".5rem",
    paddingRight: ".5rem",
  },
  animate: (isSelected: boolean) => ({
    gap: isSelected ? ".5rem" : 0,
    paddingLeft: isSelected ? "1rem" : ".5rem",
    paddingRight: isSelected ? "1rem" : ".5rem",
  }),
};

const spanVariants = {
  initial: { width: 0, opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

const transition = { delay: 0.1, type: "spring" as const, bounce: 0, duration: 0.6 };

const MotionLink = motion.create(Link);

function SeparatorLine() {
  return (
    <div className="mx-1 h-[24px] w-[1.2px] bg-border" aria-hidden="true" />
  );
}

export function ExpandableTabs({
  tabs,
  className,
  activeColor = "text-primary",
  defaultSelected = 0,
  onChange,
  leading,
  trailing,
  expandLabels = true,
}: ExpandableTabsProps) {
  const [selected, setSelected] = React.useState<number | null>(defaultSelected);
  const outsideClickRef = React.useRef<HTMLDivElement>(null!);

  useOnClickOutside(outsideClickRef, () => {
    setSelected(null);
    onChange?.(null);
  });

  const handleSelect = (index: number) => {
    setSelected(index);
    onChange?.(index);
  };

  return (
    <div
      ref={outsideClickRef}
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-2xl border bg-background p-1 shadow-sm",
        className,
      )}
    >
      {leading ? (
        <>
          {leading}
          <SeparatorLine />
        </>
      ) : null}

      {tabs.map((tab, index) => {
        if (tab.type === "separator") {
          return <SeparatorLine key={`separator-${index}`} />;
        }

        const Icon = tab.icon;
        const isSelected = selected === index;
        const tabClassName = cn(
          "relative flex items-center rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-300",
          isSelected
            ? cn("bg-muted", activeColor)
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          tab.disabled &&
            "cursor-not-allowed opacity-50 hover:bg-transparent hover:text-muted-foreground",
        );
        const content = (
          <>
            <Icon size={20} />
            <AnimatePresence initial={false}>
              {expandLabels && isSelected && (
                <motion.span
                  variants={spanVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={transition}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </>
        );

        if (tab.href) {
          return (
            <MotionLink
              key={tab.title}
              href={tab.href}
              onClick={() => handleSelect(index)}
              variants={buttonVariants}
              initial={false}
              animate="animate"
              custom={expandLabels ? isSelected : false}
              transition={transition}
              aria-label={tab.title}
              title={tab.hint ?? tab.title}
              aria-current={isSelected ? "page" : undefined}
              className={tabClassName}
            >
              {content}
            </MotionLink>
          );
        }

        return (
          <motion.button
            key={tab.title}
            type="button"
            variants={buttonVariants}
            initial={false}
            animate="animate"
            custom={expandLabels ? isSelected : false}
            onClick={() => {
              if (!tab.disabled) handleSelect(index);
            }}
            transition={transition}
            disabled={tab.disabled}
            aria-label={tab.title}
            aria-disabled={tab.disabled ? true : undefined}
            title={tab.hint ?? tab.title}
            aria-current={isSelected ? "page" : undefined}
            className={tabClassName}
          >
            {content}
          </motion.button>
        );
      })}

      {trailing ? (
        <>
          <SeparatorLine />
          {trailing}
        </>
      ) : null}
    </div>
  );
}
