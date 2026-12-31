"use client";

import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { addDays, isSameDay, isToday } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Slot } from "radix-ui";
import {
  type ButtonHTMLAttributes,
  type ComponentProps,
  createContext,
  type HTMLAttributes,
  type MouseEventHandler,
  type ReactNode,
  useContext,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Context for sharing state between components
type MiniCalendarContextType = {
  selectedDate: Date | null | undefined;
  onDateSelect: (date: Date) => void;
  startDate: Date;
  onNavigate: (direction: "prev" | "next") => void;
  days: number;
};

const MiniCalendarContext = createContext<MiniCalendarContextType | null>(null);

const useMiniCalendar = () => {
  const context = useContext(MiniCalendarContext);

  if (!context) {
    throw new Error("MiniCalendar components must be used within MiniCalendar");
  }

  return context;
};

// Helper function to get array of consecutive dates
const getDays = (startDate: Date, count: number): Date[] => {
  const days: Date[] = [];
  for (let i = 0; i < count; i++) {
    days.push(addDays(startDate, i));
  }
  return days;
};

const WEEKDAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

// Helper function to format date
const formatDate = (date: Date) => {
  const weekday = WEEKDAY_LABELS[date.getDay()];
  const day = String(date.getDate());

  return { weekday, day };
};

export type MiniCalendarProps = HTMLAttributes<HTMLDivElement> & {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  startDate?: Date;
  defaultStartDate?: Date;
  onStartDateChange?: (date: Date | undefined) => void;
  days?: number;
};

export const MiniCalendar = ({
  value,
  defaultValue,
  onValueChange,
  startDate,
  defaultStartDate = new Date(),
  onStartDateChange,
  days = 5,
  className,
  children,
  ...props
}: MiniCalendarProps) => {
  const [selectedDate, setSelectedDate] = useControllableState<
    Date | undefined
  >({
    prop: value,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const [currentStartDate, setCurrentStartDate] = useControllableState({
    prop: startDate,
    defaultProp: defaultStartDate,
    onChange: onStartDateChange,
  });

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
  };

  const handleNavigate = (direction: "prev" | "next") => {
    const newStartDate = addDays(
      currentStartDate || new Date(),
      direction === "next" ? days : -days
    );
    setCurrentStartDate(newStartDate);
  };

  const contextValue: MiniCalendarContextType = {
    selectedDate: selectedDate || null,
    onDateSelect: handleDateSelect,
    startDate: currentStartDate || new Date(),
    onNavigate: handleNavigate,
    days,
  };

  return (
    <MiniCalendarContext.Provider value={contextValue}>
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg border bg-background p-2",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </MiniCalendarContext.Provider>
  );
};

export type MiniCalendarNavigationProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    direction: "prev" | "next";
    asChild?: boolean;
  };

export const MiniCalendarNavigation = ({
  direction,
  asChild = false,
  children,
  onClick,
  ...props
}: MiniCalendarNavigationProps) => {
  const { onNavigate } = useMiniCalendar();
  const Icon = direction === "prev" ? ChevronLeftIcon : ChevronRightIcon;

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    onNavigate(direction);
    onClick?.(event);
  };

  if (asChild) {
    return (
      <Slot.Root onClick={handleClick} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <Button
      onClick={handleClick}
      size={asChild ? undefined : "icon"}
      type="button"
      variant={asChild ? undefined : "ghost"}
      {...props}
    >
      {children ?? <Icon className="size-4" />}
    </Button>
  );
};

export type MiniCalendarDaysProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> & {
  children: (date: Date) => ReactNode;
};

export const MiniCalendarDays = ({
  className,
  children,
  ...props
}: MiniCalendarDaysProps) => {
  const { startDate, days: dayCount } = useMiniCalendar();
  const days = getDays(startDate, dayCount);

  return (
    <div className={cn("flex items-center gap-1", className)} {...props}>
      {days.map((date) => children(date))}
    </div>
  );
};

export type MiniCalendarDayProps = ComponentProps<typeof Button> & {
  date: Date;
  /** Optional reference date for highlighting "today" (defaults to the real current date). */
  today?: Date;
  /** Shows a small indicator under the date, e.g. when a session is scheduled. */
  hasSession?: boolean;
  /** Indicator color; defaults to white. */
  sessionColor?: string;
};

export const MiniCalendarDay = ({
  date,
  today,
  hasSession = false,
  sessionColor,
  className,
  ...props
}: MiniCalendarDayProps) => {
  const { selectedDate, onDateSelect } = useMiniCalendar();
  const { weekday, day } = formatDate(date);
  const isSelected = selectedDate && isSameDay(date, selectedDate);
  const isTodayDate = today ? isSameDay(date, today) : isToday(date);

  return (
    <Button
      aria-pressed={isSelected ? true : undefined}
      aria-label={`${weekday}, ${day}`}
      className={cn(
        "group/day h-auto min-w-[3rem] flex-1 shrink-0 flex-col gap-0.5 rounded-[1.25rem] border-0 bg-transparent px-1 py-0.5 text-xs text-white hover:bg-white/10 hover:text-white focus-visible:border-white/60 focus-visible:ring-white/30",
        className
      )}
      onClick={() => onDateSelect(date)}
      size="sm"
      type="button"
      variant="ghost"
      {...props}
    >
      <span
        className={cn(
          "text-[10px] font-semibold leading-none text-white/60 transition-colors",
          (isSelected || isTodayDate) && "text-white"
        )}
      >
        {weekday}
      </span>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-full text-base font-bold leading-none text-white transition-colors",
          isTodayDate &&
            !isSelected &&
            "ring-1 ring-white/45",
          isSelected &&
            "bg-white text-[#1e43e8] shadow-[0_8px_20px_rgba(7,18,80,0.22)]"
        )}
      >
        {day}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full transition-colors",
          !hasSession && "bg-transparent"
        )}
        style={
          hasSession ? { backgroundColor: sessionColor ?? "#ffffff" } : undefined
        }
      />
    </Button>
  );
};
