import type { Language } from '../types.ts';

export function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  const now = new Date();
  return formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseIsoDate(iso: string | null | undefined): { year: number; month: number; day: number } | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function formatDisplayDate(iso: string | null | undefined, lang: Language): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso || '—';
  const dt = new Date(parsed.year, parsed.month, parsed.day);
  if (lang === 'vi') {
    const dd = String(parsed.day).padStart(2, '0');
    const mm = String(parsed.month + 1).padStart(2, '0');
    return `${dd}/${mm}/${parsed.year}`;
  }
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatLongDate(iso: string, lang: Language): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  const dt = new Date(parsed.year, parsed.month, parsed.day);
  if (lang === 'vi') {
    const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dd = String(parsed.day).padStart(2, '0');
    const mm = String(parsed.month + 1).padStart(2, '0');
    return `${weekdays[dt.getDay()]}, ${dd}/${mm}/${parsed.year}`;
  }
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthTitle(year: number, monthIndex: number, lang: Language): string {
  const dt = new Date(year, monthIndex, 1);
  if (lang === 'vi') {
    return `Tháng ${monthIndex + 1}, ${year}`;
  }
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getWeekdayHeaders(lang: Language): string[] {
  // Monday-first grid (standard in Vietnam & academic calendars)
  return lang === 'vi'
    ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  weekday: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Convert JS weekday (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  const prevMonthLastDate = new Date(year, monthIndex, 0).getDate();
  const prevYear = monthIndex === 0 ? year - 1 : year;
  const prevMonth = monthIndex === 0 ? 11 : monthIndex - 1;
  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthLastDate - i;
    const dt = new Date(prevYear, prevMonth, day);
    cells.push({
      iso: formatIsoDate(prevYear, prevMonth, day),
      day,
      inCurrentMonth: false,
      weekday: dt.getDay(),
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, monthIndex, day);
    cells.push({
      iso: formatIsoDate(year, monthIndex, day),
      day,
      inCurrentMonth: true,
      weekday: dt.getDay(),
    });
  }

  // Trailing days from next month to fill full weeks (35 or 42 cells)
  const totalCells = cells.length <= 35 ? 35 : 42;
  const nextYear = monthIndex === 11 ? year + 1 : year;
  const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const dt = new Date(nextYear, nextMonth, nextDay);
    cells.push({
      iso: formatIsoDate(nextYear, nextMonth, nextDay),
      day: nextDay,
      inCurrentMonth: false,
      weekday: dt.getDay(),
    });
    nextDay += 1;
  }

  return cells;
}

/**
 * Parses Vietnamese & English class schedule strings (e.g. "T3 & T6 • 18:00", "T4 & CN", "Mon & Thu")
 * into JS weekday indices (0 = Sun, 1 = Mon, ..., 6 = Sat).
 */
export function parseScheduleWeekdays(scheduleInfo: string | null | undefined): number[] {
  if (!scheduleInfo) return [];
  const text = scheduleInfo.toLowerCase();
  const days = new Set<number>();

  // Vietnamese: T2=Mon(1), T3=Tue(2), T4=Wed(3), T5=Thu(4), T6=Fri(5), T7=Sat(6), CN=Sun(0)
  if (/\bt2\b|thứ\s*2|thứ\s*hai|\bmon\b|monday/.test(text)) days.add(1);
  if (/\bt3\b|thứ\s*3|thứ\s*ba|\btue\b|tuesday/.test(text)) days.add(2);
  if (/\bt4\b|thứ\s*4|thứ\s*tư|\bwed\b|wednesday/.test(text)) days.add(3);
  if (/\bt5\b|thứ\s*5|thứ\s*năm|\bthu\b|thursday/.test(text)) days.add(4);
  if (/\bt6\b|thứ\s*6|thứ\s*sáu|\bfri\b|friday/.test(text)) days.add(5);
  if (/\bt7\b|thứ\s*7|thứ\s*bảy|\bsat\b|saturday/.test(text)) days.add(6);
  if (/\bcn\b|chủ\s*nhật|\bsun\b|sunday/.test(text)) days.add(0);

  return Array.from(days).sort();
}
