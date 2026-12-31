"use client";

/**
 * Adapted from Cue Foundations' "Cell-to-Card Calendar Expansion" (MIT).
 * Source: https://github.com/aloksivastava1025-prog/cue-foundations
 *
 * Changes for this app:
 * - scoped CSS so the original global body/theme styles cannot leak into the page
 * - month and event data passed as props instead of hard-coded demo data
 * - light theme to sit inside the member page
 * - keyboard/focus handling and a light accessible detail dialog
 */

import Link from "next/link";
import { ChevronLeft, ChevronRight, Flame, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type CalendarEventStatus =
  | "present"
  | "today"
  | "upcoming"
  | "absent"
  | "not-started";

export type CalendarEventAccent = "boxing" | "muay-thai" | "attended" | "mixed" | "holiday";

export type CellToCardLegendTone = CalendarEventStatus;

export type CellToCardLegendItem =
  | { label: string; tone: CellToCardLegendTone; accent?: never }
  | { label: string; accent: CalendarEventAccent; tone?: never };

export type CellToCardCalendarAction = {
  href?: string;
  onClick?: () => void;
  label: string;
};

export type CellToCardCalendarEvent = {
  date: number;
  title: string;
  description: string;
  badge: string;
  status: CalendarEventStatus;
  accent?: CalendarEventAccent;
  weekLabel?: string;
  action?: CellToCardCalendarAction;
  actions?: CellToCardCalendarAction[];
};

export type CellToCardCalendarExpansionProps = {
  year: number;
  /** Zero-based month, matching JavaScript's Date API. */
  month: number;
  /** Omit when the viewed month is not the current month. */
  today?: number;
  /** Optional accent per day for dates without an event, such as the default weekly schedule. */
  dayAccents?: Record<number, CalendarEventAccent>;
  events: CellToCardCalendarEvent[];
  /** Makes dates without an event clickable and calls this with the day of month. */
  onEmptyDateClick?: (date: number) => void;
  /** When set (and onEmptyDateClick is not), dates without an event open the detail card with this content. */
  emptyDayDetail?: {
    title: string;
    description: string;
    badge: string;
  };
  eyebrow?: string;
  legend?: CellToCardLegendItem[];
  legendPosition?: "top" | "bottom";
  onPreviousMonth?: () => void;
  onNextMonth?: () => void;
  previousMonthDisabled?: boolean;
  nextMonthDisabled?: boolean;
  className?: string;
};

const WEEKDAYS = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"] as const;

const DEFAULT_LEGEND: CellToCardLegendItem[] = [
  { label: "Hadir", tone: "present" },
  { label: "Akan datang", tone: "upcoming" },
];

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
});

function formatDate(year: number, month: number, date: number) {
  return dateFormatter.format(new Date(year, month, date));
}

export function CellToCardCalendarExpansion({
  year,
  month,
  today,
  dayAccents,
  events,
  onEmptyDateClick,
  emptyDayDetail,
  eyebrow = "Jadwal latihan",
  legend = DEFAULT_LEGEND,
  legendPosition = "top",
  onPreviousMonth,
  onNextMonth,
  previousMonthDisabled = false,
  nextMonthDisabled = false,
  className,
}: CellToCardCalendarExpansionProps) {
  const hasMonthNavigation = Boolean(onPreviousMonth || onNextMonth);
  const [selected, setSelected] = useState<CellToCardCalendarEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastRectRef = useRef<DOMRect | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingOpenRef = useRef<DOMRect | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialogId = useId();

  const monthLabel = monthFormatter.format(new Date(year, month, 1));
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const todayWeekday = today ? (new Date(year, month, today).getDay() + 6) % 7 : -1;

  const eventsByDate = useMemo(() => {
    const map = new Map<number, CellToCardCalendarEvent>();
    events.forEach((event) => map.set(event.date, event));
    return map;
  }, [events]);

  const closeCard = useCallback(() => {
    const card = cardRef.current;
    const overlay = overlayRef.current;
    if (!card || !overlay) return;

    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);

    setIsOpen(false);
    overlay.classList.remove("is-active");
    card.classList.remove("is-active");
    card.style.pointerEvents = "none";
    lastTriggerRef.current?.focus({ preventScroll: true });

    if (lastRectRef.current) {
      const rect = lastRectRef.current;
      card.style.transition =
        "top 500ms cubic-bezier(0.22, 1, 0.36, 1), left 500ms cubic-bezier(0.22, 1, 0.36, 1), width 500ms cubic-bezier(0.22, 1, 0.36, 1), height 500ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 500ms cubic-bezier(0.22, 1, 0.36, 1), background-color 400ms";
      card.style.top = `${rect.top}px`;
      card.style.left = `${rect.left}px`;
      card.style.width = `${rect.width}px`;
      card.style.height = `${rect.height}px`;
    }

    closeTimerRef.current = setTimeout(() => {
      if (cardRef.current) {
        cardRef.current.style.opacity = "0";
      }
      setSelected(null);
    }, 500);
  }, []);

  const runAction = (action?: CellToCardCalendarAction) => {
    if (!action?.onClick) return;

    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    overlayRef.current?.classList.remove("is-active");
    cardRef.current?.classList.remove("is-active");
    if (cardRef.current) {
      cardRef.current.style.opacity = "0";
      cardRef.current.style.pointerEvents = "none";
    }
    lastTriggerRef.current?.focus({ preventScroll: true });
    setIsOpen(false);
    setSelected(null);
    action.onClick();
  };

  const openCard = (cellEl: HTMLButtonElement, event: CellToCardCalendarEvent) => {
    const card = cardRef.current;
    const overlay = overlayRef.current;
    if (!card || !overlay) return;

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    const rect = cellEl.getBoundingClientRect();
    lastRectRef.current = rect;
    lastTriggerRef.current = cellEl;
    pendingOpenRef.current = rect;

    card.classList.remove("is-active");
    card.style.transition = "none";
    card.style.top = `${rect.top}px`;
    card.style.left = `${rect.left}px`;
    card.style.width = `${rect.width}px`;
    card.style.height = `${rect.height}px`;
    card.style.opacity = "1";
    card.style.pointerEvents = "none";
    overlay.classList.add("is-active");

    setSelected(event);
    setIsOpen(true);
  };

  useLayoutEffect(() => {
    if (!isOpen || !selected) return;
    const startRect = pendingOpenRef.current;
    if (!startRect) return;
    pendingOpenRef.current = null;

    const card = cardRef.current;
    if (!card) return;

    const finalWidth = Math.min(420, window.innerWidth - 32);
    const maxHeight = window.innerHeight - 48;

    card.style.transition = "none";
    card.style.top = `${startRect.top}px`;
    card.style.left = `${startRect.left}px`;
    card.style.width = `${startRect.width}px`;
    card.style.height = `${startRect.height}px`;
    card.style.pointerEvents = "none";

    // Measure natural height at the final width so the card never clips its
    // content; cap it to the viewport and let the body scroll instead.
    card.style.width = `${finalWidth}px`;
    card.style.height = "auto";
    const naturalHeight = Math.ceil(card.scrollHeight);
    const finalHeight = Math.min(Math.max(naturalHeight, 180), maxHeight);

    card.style.width = `${startRect.width}px`;
    card.style.height = `${startRect.height}px`;
    void card.offsetWidth;

    requestAnimationFrame(() => {
      card.style.transition =
        "top 600ms cubic-bezier(0.22, 1, 0.36, 1), left 600ms cubic-bezier(0.22, 1, 0.36, 1), width 600ms cubic-bezier(0.22, 1, 0.36, 1), height 600ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 600ms cubic-bezier(0.22, 1, 0.36, 1), background-color 400ms";
      card.style.top = `${(window.innerHeight - finalHeight) / 2}px`;
      card.style.left = `${(window.innerWidth - finalWidth) / 2}px`;
      card.style.width = `${finalWidth}px`;
      card.style.height = `${finalHeight}px`;
      card.style.pointerEvents = "auto";
      card.classList.add("is-active");
      closeButtonRef.current?.focus({ preventScroll: true });
    });
  }, [isOpen, selected]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCard();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeCard]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const legendItems = (
    <>
      {legend.map((item) => (
        <span key={`${item.accent ?? item.tone}-${item.label}`}>
          <i
            className={cn(
              "fcc-cal-legend-dot",
              item.accent ? `is-accent-${item.accent}` : `is-${item.tone}`,
            )}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </>
  );

  const selectedActions = selected
    ? [
        ...(selected.actions ?? []),
        ...(selected.action ? [selected.action] : []),
      ]
    : [];

  return (
    <>
      <style>{CSS}</style>

      <div className={cn("fcc-calendar", className)}>
        <div className="fcc-cal-toolbar">
          <div>
            <p className="fcc-cal-kicker">{eyebrow}</p>
            <p className="fcc-cal-month">{monthLabel}</p>
          </div>

          {legendPosition === "top" ? (
            <div className="fcc-cal-legend" aria-label="Keterangan status kalender">
              {legendItems}
            </div>
          ) : null}

          {hasMonthNavigation ? (
            <div className="fcc-cal-nav">
              {onPreviousMonth ? (
                <button
                  type="button"
                  className="fcc-cal-nav-button"
                  onClick={onPreviousMonth}
                  disabled={previousMonthDisabled}
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
              ) : null}
              {onNextMonth ? (
                <button
                  type="button"
                  className="fcc-cal-nav-button"
                  onClick={onNextMonth}
                  disabled={nextMonthDisabled}
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="fcc-cal-header-row" aria-hidden="true">
          {WEEKDAYS.map((label, index) => (
            <div key={label} className={cn("fcc-cal-header", index === todayWeekday && "is-active")}>
              {label}
            </div>
          ))}
        </div>

        <div className="fcc-cal-grid" aria-label={`Kalender ${monthLabel}`}>
          {Array.from({ length: totalCells }).map((_, index) => {
            const day = index - startOffset + 1;
            const isEmpty = day < 1 || day > daysInMonth;

            if (isEmpty) {
              return <div key={`empty-${index}`} aria-hidden="true" className="fcc-cal-cell is-empty" />;
            }

            const event = eventsByDate.get(day);
            const isToday = day === today;
            const accent = event?.accent ?? dayAccents?.[day];
            const cellClass = cn(
              "fcc-cal-cell",
              isToday && "is-today",
              event && "has-event",
              event && `is-${event.status}`,
              accent && `is-accent-${accent}`,
            );

            if (!event) {
              if (onEmptyDateClick) {
                return (
                  <button
                    key={day}
                    type="button"
                    className={cn(cellClass, "is-clickable")}
                    onClick={() => onEmptyDateClick(day)}
                    aria-label={`${formatDate(year, month, day)}, ${accent === "holiday" ? "libur" : "tidak ada sesi"}`}
                  >
                    <span className="fcc-cal-day">{day}</span>
                  </button>
                );
              }
              if (emptyDayDetail) {
                const emptyEvent: CellToCardCalendarEvent = {
                  date: day,
                  title: emptyDayDetail.title,
                  description: emptyDayDetail.description,
                  badge: emptyDayDetail.badge,
                  status: "not-started",
                  accent,
                };
                const dateLabel = formatDate(year, month, day);
                return (
                  <button
                    key={day}
                    type="button"
                    className={cn(cellClass, "is-clickable")}
                    onClick={(clickEvent) => openCard(clickEvent.currentTarget, emptyEvent)}
                    aria-label={`${emptyEvent.title}, ${dateLabel}, ${emptyEvent.badge}`}
                    aria-haspopup="dialog"
                    aria-expanded={isOpen && selected?.date === day}
                    aria-controls={`${dialogId}-card`}
                  >
                    <span className="fcc-cal-day">{day}</span>
                  </button>
                );
              }
              return (
                <div key={day} className={cellClass}>
                  <span className="fcc-cal-day">{day}</span>
                </div>
              );
            }

            const dateLabel = formatDate(year, month, day);

            return (
              <button
                key={day}
                type="button"
                className={cn(cellClass, "is-clickable")}
                onClick={(clickEvent) => openCard(clickEvent.currentTarget, event)}
                aria-label={`${event.title}, ${dateLabel}, ${event.badge}`}
                aria-haspopup="dialog"
                aria-expanded={isOpen && selected?.date === day}
                aria-controls={`${dialogId}-card`}
              >
                <span className="fcc-cal-icon" aria-hidden="true">
                  <Flame className="size-4" strokeWidth={2.2} />
                </span>
                <span className="fcc-cal-day">{day}</span>
              </button>
            );
          })}
        </div>

        {legendPosition === "bottom" ? (
          <div className="fcc-cal-legend is-bottom" aria-label="Keterangan status kalender">
            {legendItems}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        ref={overlayRef}
        className="fcc-cal-overlay"
        onClick={closeCard}
        tabIndex={-1}
        aria-hidden="true"
      />

      <div
        id={`${dialogId}-card`}
        ref={cardRef}
        className="fcc-cal-expanded"
        data-accent={selected?.accent}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        aria-labelledby={selected ? `${dialogId}-title` : undefined}
      >
        <div className="fcc-cal-expanded-inner">
          {selected ? (
            <>
              <div className="fcc-cal-expanded-header">
                <span className="fcc-cal-expanded-icon" aria-hidden="true">
                  <Flame className="size-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p id={`${dialogId}-title`} className="fcc-cal-expanded-title">
                    {selected.title}
                  </p>
                  <p className="fcc-cal-expanded-date">{formatDate(year, month, selected.date)}</p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className="fcc-cal-close"
                  onClick={closeCard}
                  aria-label="Tutup detail jadwal"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="fcc-cal-expanded-body">
                <p className="fcc-cal-expanded-copy">{selected.description}</p>
                <div className="fcc-cal-expanded-meta">
                  <span className={cn("fcc-cal-badge", `is-${selected.status}`)}>{selected.badge}</span>
                  {selected.weekLabel ? <span className="fcc-cal-week">{selected.weekLabel}</span> : null}
                </div>
              </div>

              {selectedActions.length > 0 ? (
                <div className="fcc-cal-expanded-actions">
                  {selectedActions.map((action, index) =>
                    action.href ? (
                      <Link
                        key={`${action.label}-${index}`}
                        href={action.href}
                        className="fcc-cal-action"
                      >
                        {action.label}
                      </Link>
                    ) : (
                      <button
                        key={`${action.label}-${index}`}
                        type="button"
                        className="fcc-cal-action"
                        onClick={() => runAction(action)}
                      >
                        {action.label}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

const CSS = `
  .fcc-calendar {
    width: 100%;
    color: #101633;
  }
  .fcc-cal-toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
  }
  .fcc-cal-kicker {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.14em;
    line-height: 1;
    text-transform: uppercase;
    color: #8490a8;
  }
  .fcc-cal-month {
    margin-top: 3px;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.1;
    color: #101633;
  }
  .fcc-cal-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding-top: 2px;
  }
  .fcc-cal-legend span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 9px;
    font-weight: 600;
    color: #8490a8;
  }
  .fcc-cal-legend-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
  }
  .fcc-cal-legend-dot.is-present { background: #1e8450; }
  .fcc-cal-legend-dot.is-upcoming { background: #2046e9; }
  .fcc-cal-legend-dot.is-absent { background: #c53b4a; }
  .fcc-cal-legend-dot.is-not-started { background: #8490a8; }
  .fcc-cal-legend.is-bottom {
    justify-content: center;
    gap: 14px;
    margin-top: 16px;
    padding-top: 0;
  }
  .fcc-cal-nav {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-top: 2px;
  }
  .fcc-cal-nav-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 1px solid #dce4f4;
    border-radius: 999px;
    background: #ffffff;
    color: #2046e9;
    cursor: pointer;
    transition: background-color 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
  }
  .fcc-cal-nav-button:hover:not(:disabled) {
    border-color: #c9d6ff;
    background: #eef3ff;
  }
  .fcc-cal-nav-button:focus-visible {
    outline: 2px solid #2046e9;
    outline-offset: 2px;
  }
  .fcc-cal-nav-button:disabled {
    cursor: not-allowed;
    opacity: 0.35;
  }
  .fcc-cal-nav-button svg {
    width: 16px;
    height: 16px;
  }

  .fcc-cal-header-row,
  .fcc-cal-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
  }
  .fcc-cal-header {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    border-radius: 14px;
    background: #f1f4fb;
    color: #8490a8;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.05em;
  }
  .fcc-cal-header.is-active {
    background: #ffffff;
    color: #2046e9;
    box-shadow: inset 0 0 0 1px #c9d6ff;
  }
  .fcc-cal-grid { margin-top: 6px; }

  .fcc-cal-cell {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    width: 100%;
    aspect-ratio: 1;
    padding: 0 0 6px;
    border: 1px solid transparent;
    border-radius: 12px;
    background: #f8faff;
    color: #101633;
    font: inherit;
    cursor: default;
    transition:
      transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
      background-color 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;
    animation: fccCalFadeScale 0.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
  button.fcc-cal-cell { appearance: none; }
  .fcc-cal-cell.is-empty {
    background: transparent;
    border-color: transparent;
    pointer-events: none;
  }
  .fcc-cal-cell.has-event {
    cursor: pointer;
    background: #eef3ff;
    border-color: #dbe4fb;
  }
  .fcc-cal-cell.is-clickable {
    cursor: pointer;
  }
  .fcc-cal-cell.is-clickable:hover {
    transform: scale(1.06);
    z-index: 5;
    border-color: #b9c9f8;
    box-shadow: 0 10px 20px rgba(32, 70, 233, 0.12);
  }
  .fcc-cal-cell.is-clickable:focus-visible {
    outline: 2px solid #2046e9;
    outline-offset: 2px;
  }
  .fcc-cal-cell.is-today {
    background: #ffffff;
    border-color: #2046e9;
    box-shadow: inset 0 0 0 1px #2046e9;
  }
  .fcc-cal-cell.is-today .fcc-cal-day { color: #2046e9; }

  .fcc-cal-day {
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    color: #6f7c95;
  }
  .fcc-cal-cell.has-event .fcc-cal-day {
    color: #2046e9;
    font-weight: 800;
  }
  .fcc-cal-icon {
    position: absolute;
    top: 7px;
    left: 50%;
    display: flex;
    transform: translateX(-50%);
    color: #2046e9;
  }
  .fcc-cal-cell.is-present .fcc-cal-icon { color: #1e8450; }
  .fcc-cal-cell.is-absent .fcc-cal-icon { color: #c53b4a; }
  .fcc-cal-cell.is-not-started .fcc-cal-icon { color: #8490a8; }
  .fcc-cal-legend-dot.is-accent-boxing { background: #dc2626; }
  .fcc-cal-legend-dot.is-accent-muay-thai { background: #2563eb; }
  .fcc-cal-legend-dot.is-accent-attended { background: #16a34a; }
  .fcc-cal-legend-dot.is-accent-mixed { background: #7c3aed; }
  .fcc-cal-legend-dot.is-accent-holiday { background: #94a3b8; }

  .fcc-cal-cell.is-accent-boxing {
    background: #fef2f2;
    border-color: #fecaca;
  }
  .fcc-cal-cell.is-accent-muay-thai {
    background: #eff6ff;
    border-color: #bfdbfe;
  }
  .fcc-cal-cell.is-accent-attended {
    background: #f0fdf4;
    border-color: #bbf7d0;
  }
  .fcc-cal-cell.is-accent-mixed {
    background: #f5f3ff;
    border-color: #ddd6fe;
  }
  .fcc-cal-cell.is-accent-boxing .fcc-cal-icon,
  .fcc-cal-cell.is-accent-boxing .fcc-cal-day { color: #dc2626; }
  .fcc-cal-cell.is-accent-muay-thai .fcc-cal-icon,
  .fcc-cal-cell.is-accent-muay-thai .fcc-cal-day { color: #2563eb; }
  .fcc-cal-cell.is-accent-attended .fcc-cal-icon,
  .fcc-cal-cell.is-accent-attended .fcc-cal-day { color: #15803d; }
  .fcc-cal-cell.is-accent-mixed .fcc-cal-icon,
  .fcc-cal-cell.is-accent-mixed .fcc-cal-day { color: #7c3aed; }
  .fcc-cal-cell.is-clickable.is-accent-boxing:hover {
    border-color: #fca5a5;
    box-shadow: 0 10px 20px rgba(220, 38, 38, 0.14);
  }
  .fcc-cal-cell.is-clickable.is-accent-muay-thai:hover {
    border-color: #93c5fd;
    box-shadow: 0 10px 20px rgba(37, 99, 235, 0.14);
  }
  .fcc-cal-cell.is-clickable.is-accent-attended:hover {
    border-color: #86efac;
    box-shadow: 0 10px 20px rgba(22, 163, 74, 0.14);
  }
  .fcc-cal-cell.is-clickable.is-accent-mixed:hover {
    border-color: #c4b5fd;
    box-shadow: 0 10px 20px rgba(124, 58, 237, 0.14);
  }
  .fcc-cal-cell.is-clickable.is-accent-boxing:focus-visible { outline-color: #dc2626; }
  .fcc-cal-cell.is-clickable.is-accent-muay-thai:focus-visible { outline-color: #2563eb; }
  .fcc-cal-cell.is-clickable.is-accent-attended:focus-visible { outline-color: #16a34a; }
  .fcc-cal-cell.is-clickable.is-accent-mixed:focus-visible { outline-color: #7c3aed; }
  .fcc-cal-cell.is-today.is-accent-boxing {
    border-color: #dc2626;
    box-shadow: inset 0 0 0 1px #dc2626;
  }
  .fcc-cal-cell.is-today.is-accent-muay-thai {
    border-color: #2563eb;
    box-shadow: inset 0 0 0 1px #2563eb;
  }
  .fcc-cal-cell.is-today.is-accent-attended {
    border-color: #16a34a;
    box-shadow: inset 0 0 0 1px #16a34a;
  }
  .fcc-cal-cell.is-today.is-accent-mixed {
    border-color: #7c3aed;
    box-shadow: inset 0 0 0 1px #7c3aed;
  }

  .fcc-cal-cell.is-accent-holiday {
    background: #f1f2f4;
    border-color: #d9dde3;
  }
  .fcc-cal-cell.is-accent-holiday .fcc-cal-icon,
  .fcc-cal-cell.is-accent-holiday .fcc-cal-day { color: #64748b; }
  .fcc-cal-cell.is-clickable.is-accent-holiday:hover {
    border-color: #cbd5e1;
    box-shadow: 0 10px 20px rgba(100, 116, 139, 0.14);
  }
  .fcc-cal-cell.is-clickable.is-accent-holiday:focus-visible { outline-color: #64748b; }
  .fcc-cal-cell.is-today.is-accent-holiday {
    border-color: #64748b;
    box-shadow: inset 0 0 0 1px #64748b;
  }

  @keyframes fccCalFadeScale {
    0% { opacity: 0; transform: scale(0.9) translateY(4px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }

  .fcc-cal-overlay {
    position: fixed;
    inset: 0;
    z-index: 100;
    border: 0;
    padding: 0;
    background: rgba(16, 22, 51, 0.48);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.35s ease;
  }
  .fcc-cal-overlay.is-active {
    opacity: 1;
    pointer-events: auto;
  }

  .fcc-cal-expanded {
    position: fixed;
    z-index: 101;
    overflow: hidden;
    border: 1px solid #e5eaf4;
    border-radius: 12px;
    background: #ffffff;
    box-shadow:
      0 30px 60px rgba(16, 22, 51, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
    opacity: 0;
    pointer-events: none;
  }
  .fcc-cal-expanded.is-active { border-radius: 24px; }
  .fcc-cal-expanded-inner {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  .fcc-cal-expanded-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 18px 20px 14px;
    border-bottom: 1px solid #eef2f9;
  }
  .fcc-cal-expanded-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex: 0 0 auto;
    border-radius: 14px;
    background: #eef3ff;
    color: #2046e9;
  }
  .fcc-cal-expanded-title {
    overflow: hidden;
    color: #101633;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fcc-cal-expanded-date {
    margin-top: 3px;
    color: #73809c;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
  }
  .fcc-cal-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    flex: 0 0 auto;
    margin: -4px -6px 0 0;
    border: 0;
    border-radius: 999px;
    background: #f1f4fb;
    color: #4b5870;
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
  }
  .fcc-cal-close svg {
    width: 18px;
    height: 18px;
  }
  .fcc-cal-close:hover {
    background: #e4eaf8;
    color: #101633;
  }
  .fcc-cal-close:active {
    transform: scale(0.95);
  }
  .fcc-cal-close:focus-visible,
  .fcc-cal-action:focus-visible {
    outline: 2px solid #2046e9;
    outline-offset: 2px;
  }
  .fcc-cal-expanded-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 14px 20px 10px;
    scrollbar-width: none;
  }
  .fcc-cal-expanded-body::-webkit-scrollbar {
    display: none;
  }
  .fcc-cal-expanded-copy {
    color: #4b5870;
    font-size: 13px;
    line-height: 1.6;
  }
  .fcc-cal-expanded-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
  }
  .fcc-cal-badge {
    display: inline-flex;
    border-radius: 999px;
    padding: 5px 10px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.2;
  }
  .fcc-cal-badge.is-present { background: #dcf8e7; color: #1e8450; }
  .fcc-cal-badge.is-today { background: #2046e9; color: #ffffff; }
  .fcc-cal-badge.is-upcoming { background: #eef1f7; color: #66738e; }
  .fcc-cal-badge.is-absent { background: #ffe3e6; color: #c53b4a; }
  .fcc-cal-badge.is-not-started { background: #eef1f7; color: #66738e; }
  .fcc-cal-expanded[data-accent="boxing"] .fcc-cal-expanded-icon {
    background: #fee2e2;
    color: #dc2626;
  }
  .fcc-cal-expanded[data-accent="muay-thai"] .fcc-cal-expanded-icon {
    background: #dbeafe;
    color: #2563eb;
  }
  .fcc-cal-expanded[data-accent="attended"] .fcc-cal-expanded-icon {
    background: #dcfce7;
    color: #15803d;
  }
  .fcc-cal-expanded[data-accent="mixed"] .fcc-cal-expanded-icon {
    background: #ede9fe;
    color: #7c3aed;
  }
  .fcc-cal-expanded[data-accent="holiday"] .fcc-cal-expanded-icon {
    background: #e2e8f0;
    color: #64748b;
  }
  .fcc-cal-expanded[data-accent="boxing"] .fcc-cal-badge {
    background: #fee2e2;
    color: #b91c1c;
  }
  .fcc-cal-expanded[data-accent="muay-thai"] .fcc-cal-badge {
    background: #dbeafe;
    color: #1d4ed8;
  }
  .fcc-cal-expanded[data-accent="attended"] .fcc-cal-badge {
    background: #dcfce7;
    color: #166534;
  }
  .fcc-cal-expanded[data-accent="mixed"] .fcc-cal-badge {
    background: #ede9fe;
    color: #6d28d9;
  }
  .fcc-cal-expanded[data-accent="holiday"] .fcc-cal-badge {
    background: #e2e8f0;
    color: #475569;
  }
  .fcc-cal-week {
    color: #73809c;
    font-size: 11px;
    font-weight: 600;
  }
  .fcc-cal-expanded-actions {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    gap: 8px;
    padding: 4px 20px 20px;
  }
  .fcc-cal-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 44px;
    border: 0;
    border-radius: 14px;
    background: #2046e9;
    padding: 10px 16px;
    color: #ffffff;
    font: inherit;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    cursor: pointer;
    box-shadow: 0 8px 18px rgba(32, 70, 233, 0.22);
    transition: background-color 0.2s ease, transform 0.15s ease;
  }
  .fcc-cal-action:hover { background: #1838c9; }
  .fcc-cal-expanded[data-accent="boxing"] .fcc-cal-action {
    background: #dc2626;
    box-shadow: 0 8px 18px rgba(220, 38, 38, 0.22);
  }
  .fcc-cal-expanded[data-accent="boxing"] .fcc-cal-action:hover { background: #b91c1c; }
  .fcc-cal-expanded[data-accent="muay-thai"] .fcc-cal-action {
    background: #2563eb;
    box-shadow: 0 8px 18px rgba(37, 99, 235, 0.22);
  }
  .fcc-cal-expanded[data-accent="muay-thai"] .fcc-cal-action:hover { background: #1d4ed8; }
  .fcc-cal-expanded[data-accent="attended"] .fcc-cal-action {
    background: #16a34a;
    box-shadow: 0 8px 18px rgba(22, 163, 74, 0.22);
  }
  .fcc-cal-expanded[data-accent="attended"] .fcc-cal-action:hover { background: #15803d; }
  .fcc-cal-expanded[data-accent="mixed"] .fcc-cal-action {
    background: #7c3aed;
    box-shadow: 0 8px 18px rgba(124, 58, 237, 0.22);
  }
  .fcc-cal-expanded[data-accent="mixed"] .fcc-cal-action:hover { background: #6d28d9; }
  .fcc-cal-expanded[data-accent="holiday"] .fcc-cal-action {
    background: #64748b;
    box-shadow: 0 8px 18px rgba(100, 116, 139, 0.22);
  }
  .fcc-cal-expanded[data-accent="holiday"] .fcc-cal-action:hover { background: #475569; }
  .fcc-cal-action:active { transform: translateY(1px); }

  @media (max-width: 360px) {
    .fcc-cal-header { font-size: 8px; }
    .fcc-cal-day { font-size: 10px; }
    .fcc-cal-icon svg { width: 14px; height: 14px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .fcc-cal-cell { animation: none; }
    .fcc-cal-cell.has-event { transition: none; }
    .fcc-cal-overlay,
    .fcc-cal-expanded { transition: none; }
  }
`;
