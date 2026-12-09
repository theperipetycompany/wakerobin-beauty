import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Globe } from 'lucide-react';
import {
  WEEKDAY_NAMES,
  formatDateKey,
  formatDisplayDate,
  formatTime24To12,
  getAvailableSlotsForDate,
  getTimezoneShortLabel,
  type AvailabilityConfig,
  type ReservedSlot,
} from '@/data/booking';

interface BookingCalendarProps {
  config: AvailabilityConfig;
  reservedSlots: ReservedSlot[];
  selectedDate: string;
  selectedTime: string;
  onSelectDate: (dateKey: string) => void;
  onSelectTime: (time24: string) => void;
  loading?: boolean;
}

export function BookingCalendar({
  config,
  reservedSlots,
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectTime,
  loading = false,
}: BookingCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11

  const tzShort = useMemo(() => getTimezoneShortLabel(config.timezone), [config.timezone]);

  // Auto-select the first available date on initial load so clients immediately see real open times
  useEffect(() => {
    if (selectedDate || loading) return;
    const probe = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    for (let offset = 0; offset <= config.bookingWindowDays; offset++) {
      const candidate = new Date(probe);
      candidate.setDate(probe.getDate() + offset);
      const key = formatDateKey(candidate);
      const openSlots = getAvailableSlotsForDate(key, config, reservedSlots, today);
      if (openSlots.length > 0) {
        onSelectDate(key);
        setViewYear(candidate.getFullYear());
        setViewMonth(candidate.getMonth());
        break;
      }
    }
  }, [config, reservedSlots, selectedDate, loading, onSelectDate, today]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{
      dateKey: string | null;
      dayNum: number | null;
      slotCount: number;
    }> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateKey: null, dayNum: null, slotCount: 0 });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(viewYear, viewMonth, day);
      const key = formatDateKey(dt);
      const slots = getAvailableSlotsForDate(key, config, reservedSlots, today);
      cells.push({ dateKey: key, dayNum: day, slotCount: slots.length });
    }

    return cells;
  }, [viewYear, viewMonth, config, reservedSlots, today]);

  const openSlotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return getAvailableSlotsForDate(selectedDate, config, reservedSlots, today);
  }, [selectedDate, config, reservedSlots, today]);

  const canGoPrevMonth =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth > today.getMonth());

  const maxDate = useMemo(() => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    d.setDate(d.getDate() + config.bookingWindowDays);
    return d;
  }, [today, config.bookingWindowDays]);

  const canGoNextMonth =
    viewYear < maxDate.getFullYear() ||
    (viewYear === maxDate.getFullYear() && viewMonth < maxDate.getMonth());

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div className="rounded-2xl bg-white/90 backdrop-blur-sm border-2 border-[#2E1A1F]/12 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-foreground/10">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
            <Calendar aria-hidden="true" className="w-3.5 h-3.5" />
            Step 1 · Choose Your Date &amp; Time
          </div>
          <p className="text-xs text-foreground/70 mt-0.5">
            Select any highlighted date to view Chiara&apos;s open 1-hour time slots.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/70 bg-[#FFFBF5] border border-foreground/10 px-3 py-1 rounded-full">
          <Globe aria-hidden="true" className="w-3 h-3 text-[#006D77]" />
          Times in {tzShort}
        </span>
      </div>

      <div className="grid md:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar Grid */}
        <div className="md:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-foreground display-text">{monthLabel}</h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!canGoPrevMonth}
                onClick={() => stepMonth(-1)}
                aria-label="Previous month"
                className="p-2 rounded-lg border border-foreground/12 text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft aria-hidden="true" className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canGoNextMonth}
                onClick={() => stepMonth(1)}
                aria-label="Next month"
                className="p-2 rounded-lg border border-foreground/12 text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {WEEKDAY_NAMES.map((d) => (
              <div
                key={d.index}
                className="text-[10px] font-semibold uppercase tracking-wider text-foreground/55 py-1"
              >
                {d.short}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateKey || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }

              const available = cell.slotCount > 0;
              const isSelected = cell.dateKey === selectedDate;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={!available}
                  onClick={() => {
                    onSelectDate(cell.dateKey!);
                    onSelectTime('');
                  }}
                  aria-label={`${formatDisplayDate(cell.dateKey)}${available ? `, ${cell.slotCount} times available` : ', unavailable'}`}
                  aria-pressed={isSelected}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-xs sm:text-sm transition-all focus-visible:outline-2 focus-visible:outline-[#8B1538] ${
                    isSelected
                      ? 'bg-[#8B1538] text-white font-semibold shadow-md scale-[1.03]'
                      : available
                        ? 'bg-[#FFFBF5] text-foreground font-medium border border-[#8B1538]/20 hover:border-[#8B1538] hover:bg-[#FFF0EB]'
                        : 'text-foreground/30 bg-transparent cursor-not-allowed'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  {available && (
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-[#FFB84D]' : 'bg-[#006D77]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-4 text-[11px] text-foreground/60">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#006D77]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#8B1538]" />
              Selected
            </span>
          </div>
        </div>

        {/* Time Slot Picker for Selected Date */}
        <div className="md:col-span-5 md:border-l md:border-foreground/10 md:pl-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground mb-1">
            <Clock aria-hidden="true" className="w-3.5 h-3.5 text-[#B45309]" />
            {selectedDate ? formatDisplayDate(selectedDate) : 'Pick a date'}
          </div>
          <p className="text-[11px] text-foreground/65 mb-4">
            1-hour virtual session ({tzShort})
          </p>

          {loading ? (
            <div className="py-10 text-center text-xs text-foreground/55">
              Checking open times…
            </div>
          ) : openSlotsForSelectedDate.length === 0 ? (
            <div className="rounded-xl bg-[#FFFBF5] border border-foreground/10 p-5 text-center text-xs text-foreground/65">
              No open slots on this date. Pick another highlighted day on the calendar.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {openSlotsForSelectedDate.map((time24) => {
                const active = selectedTime === time24;
                return (
                  <button
                    key={time24}
                    type="button"
                    onClick={() => onSelectTime(time24)}
                    aria-pressed={active}
                    className={`py-3 px-3 rounded-xl text-xs sm:text-sm font-medium border transition-all focus-visible:outline-2 focus-visible:outline-[#8B1538] ${
                      active
                        ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5] shadow-sm'
                        : 'border-foreground/15 bg-[#FFFBF5] text-foreground hover:border-[#8B1538] hover:text-[#8B1538]'
                    }`}
                  >
                    {formatTime24To12(time24)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
