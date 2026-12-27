import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Language } from '../types.ts';
import {
  buildMonthGrid,
  formatDisplayDate,
  formatIsoDate,
  formatMonthTitle,
  getTodayIso,
  getWeekdayHeaders,
  parseIsoDate,
} from '../lib/dateUtils.ts';

interface DatePickerInputProps {
  value: string;
  onChange: (nextIso: string) => void;
  lang: Language;
  placeholder?: string;
  todayLabel?: string;
  clearLabel?: string;
  allowClear?: boolean;
  disabled?: boolean;
  compact?: boolean;
  highlightedDates?: Set<string>;
  scheduledWeekdays?: number[];
  className?: string;
}

export function DatePickerInput({
  value,
  onChange,
  lang,
  placeholder,
  todayLabel,
  clearLabel,
  allowClear = false,
  disabled = false,
  compact = false,
  highlightedDates,
  scheduledWeekdays,
  className = '',
}: DatePickerInputProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const initialAnchor = useMemo(() => {
    const parsed = parseIsoDate(value);
    if (parsed) return { year: parsed.year, month: parsed.month };
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 288,
  });

  useEffect(() => {
    if (open) {
      const parsed = parseIsoDate(value);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      }
    }
  }, [open, value]);

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popoverWidth = 296;
    const popoverHeight = 336;

    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popoverWidth - 12);
    }

    let top = rect.bottom + 6;
    if (top + popoverHeight > window.innerHeight - 12 && rect.top - popoverHeight - 6 > 12) {
      top = rect.top - popoverHeight - 6;
    }

    setCoords({ top, left, width: popoverWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const weekdays = useMemo(() => getWeekdayHeaders(lang), [lang]);
  const todayIso = getTodayIso();
  const scheduledSet = useMemo(() => new Set(scheduledWeekdays ?? []), [scheduledWeekdays]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelect = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = viewYear - 4; y <= viewYear + 4; y++) {
      years.push(y);
    }
    return years;
  }, [viewYear]);

  const monthNames = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      if (lang === 'vi') return `Tháng ${idx + 1}`;
      return new Date(2026, idx, 1).toLocaleDateString('en-US', { month: 'short' });
    });
  }, [lang]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full inline-flex items-center justify-between gap-2 border border-slate-200 rounded-lg bg-white text-left transition-colors focus-brand disabled:bg-slate-50 disabled:text-slate-400 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <CalendarIcon className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-brand shrink-0`} />
          <span
            className={`font-mono-num truncate ${
              value ? 'text-slate-900 font-medium' : 'text-slate-400 font-normal'
            }`}
          >
            {value ? formatDisplayDate(value, lang) : placeholder || (lang === 'vi' ? 'Chọn ngày' : 'Select date')}
          </span>
        </span>
        {allowClear && value && !disabled ? (
          <span
            role="button"
            tabIndex={0}
            aria-label={clearLabel || 'Clear date'}
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange('');
              }
            }}
            className="p-0.5 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        ) : null}
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: coords.top, left: coords.left, width: coords.width }}
            className="fixed z-[70] bg-white border border-slate-200 rounded-xl shadow-lg p-3 select-none"
          >
            {/* Header with month & year selectors */}
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <button
                type="button"
                onClick={goPrevMonth}
                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1">
                <select
                  aria-label="Month"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="text-xs font-semibold text-slate-900 bg-transparent border border-slate-200 rounded-md px-1.5 py-1 focus-brand cursor-pointer"
                >
                  {monthNames.map((label, idx) => (
                    <option key={idx} value={idx}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Year"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="text-xs font-semibold font-mono-num text-slate-900 bg-transparent border border-slate-200 rounded-md px-1.5 py-1 focus-brand cursor-pointer"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={goNextMonth}
                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday labels */}
            <div className="grid grid-cols-7 gap-0.5 mb-1">
              {weekdays.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-[11px] font-medium text-slate-400 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell) => {
                const isSelected = cell.iso === value;
                const isToday = cell.iso === todayIso;
                const hasLogged = highlightedDates?.has(cell.iso) ?? false;
                const isScheduledDay = cell.inCurrentMonth && scheduledSet.has(cell.weekday);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handleSelect(cell.iso)}
                    className={`relative h-8 rounded-md text-xs font-mono-num flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'btn-brand font-semibold'
                        : cell.inCurrentMonth
                          ? isToday
                            ? 'bg-brand-soft text-brand font-semibold'
                            : 'text-slate-800 hover:bg-slate-100'
                          : 'text-slate-300 hover:bg-slate-50'
                    }`}
                    title={formatMonthTitle(
                      Number(cell.iso.slice(0, 4)),
                      Number(cell.iso.slice(5, 7)) - 1,
                      lang,
                    )}
                  >
                    <span>{cell.day}</span>
                    {!isSelected && (hasLogged || isScheduledDay) && (
                      <span
                        aria-hidden="true"
                        className={`w-3 h-[2px] rounded-full mt-0.5 ${
                          hasLogged ? 'bg-brand-mark' : 'bg-[#F27F12]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer quick actions */}
            <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const iso = formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  handleSelect(iso);
                }}
                className="text-xs font-medium text-brand hover:underline cursor-pointer"
              >
                {todayLabel || (lang === 'vi' ? 'Hôm nay' : 'Today')}
              </button>

              {allowClear && value ? (
                <button
                  type="button"
                  onClick={() => handleSelect('')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {clearLabel || (lang === 'vi' ? 'Xóa ngày' : 'Clear')}
                </button>
              ) : (
                <span className="text-[11px] font-mono-num text-slate-400">
                  {value || 'YYYY-MM-DD'}
                </span>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
