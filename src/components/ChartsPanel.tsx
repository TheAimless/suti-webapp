import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import type { AppTheme, ClassItem, Division, Student, TimesheetItem, TuitionPayment } from '../types.ts';
import type { Translations } from '../i18n.ts';

interface ChartsPanelProps {
  classes: ClassItem[];
  students: Student[];
  tuitionPayments: TuitionPayment[];
  timesheets: TimesheetItem[];
  hideFinanceChart?: boolean;
  financeDivisions?: Division[];
  theme: AppTheme;
  t: Translations;
}

const DIVISION_ORDER: Division[] = [
  'math_science',
  'english_online',
  'english_offline',
  'english_1on1',
];

const FINANCE_DIVISION_ORDER: Division[] = [
  'english_online',
  'english_offline',
  'english_1on1',
];

const THEME_PALETTES: Record<
  AppTheme,
  { barPrimary: string; barSecondary: string; doughnut: string[] }
> = {
  suti: {
    barPrimary: '#5FA542',
    barSecondary: '#F27F12',
    doughnut: ['#5FA542', '#F27F12', '#3B7423', '#D97706'],
  },
  classic: {
    barPrimary: '#1D4ED8',
    barSecondary: '#94A3B8',
    doughnut: ['#1D4ED8', '#0284C7', '#0F766E', '#4F46E5'],
  },
};

export function ChartsPanel({
  classes,
  students,
  tuitionPayments,
  timesheets,
  hideFinanceChart = false,
  financeDivisions,
  theme,
  t,
}: ChartsPanelProps) {
  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const doughnutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeFinanceDivisions = financeDivisions && financeDivisions.length > 0 ? financeDivisions : FINANCE_DIVISION_ORDER;

  useEffect(() => {
    const palette = THEME_PALETTES[theme];
    const classMap = new Map(classes.map((c) => [c.id, c]));
    const labels = DIVISION_ORDER.map((d) => t.divisions[d]);
    const financeLabels = activeFinanceDivisions.map((d) => t.divisions[d]);
    const allowedFinanceSet = new Set(activeFinanceDivisions);

    const tuitionByDiv = new Map<Division, number>();
    const payrollByDiv = new Map<Division, number>();
    const studentsByDiv = new Map<Division, number>();
    for (const d of DIVISION_ORDER) {
      tuitionByDiv.set(d, 0);
      payrollByDiv.set(d, 0);
      studentsByDiv.set(d, 0);
    }

    for (const p of tuitionPayments) {
      if (p.status !== 'paid') continue;
      const cls = p.classId ? classMap.get(p.classId) : undefined;
      if (!cls || !allowedFinanceSet.has(cls.division)) continue;
      tuitionByDiv.set(cls.division, (tuitionByDiv.get(cls.division) ?? 0) + p.totalAmount);
    }

    for (const ts of timesheets) {
      const cls = ts.classId ? classMap.get(ts.classId) : undefined;
      if (!cls || !allowedFinanceSet.has(cls.division)) continue;
      const net = ts.basePay + ts.bonus - ts.penalty;
      payrollByDiv.set(cls.division, (payrollByDiv.get(cls.division) ?? 0) + Math.max(0, net));
    }

    for (const stu of students) {
      if (stu.status !== 'active') continue;
      const cls = stu.classId ? classMap.get(stu.classId) : undefined;
      if (!cls) continue;
      studentsByDiv.set(cls.division, (studentsByDiv.get(cls.division) ?? 0) + 1);
    }

    let barChart: Chart | null = null;
    if (!hideFinanceChart && barCanvasRef.current) {
      barChart = new Chart(barCanvasRef.current, {
        type: 'bar',
        data: {
          labels: financeLabels,
          datasets: [
            {
              label: t.charts.tuitionLabel,
              data: activeFinanceDivisions.map((d) => Math.round((tuitionByDiv.get(d) ?? 0) / 1000)),
              backgroundColor: palette.barPrimary,
              borderRadius: 4,
              barPercentage: 0.72,
              categoryPercentage: 0.65,
            },
            {
              label: t.charts.payrollLabel,
              data: activeFinanceDivisions.map((d) => Math.round((payrollByDiv.get(d) ?? 0) / 1000)),
              backgroundColor: palette.barSecondary,
              borderRadius: 4,
              barPercentage: 0.72,
              categoryPercentage: 0.65,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                pointStyle: 'rectRounded',
                padding: 16,
                font: { family: "'Be Vietnam Pro', sans-serif", size: 12 },
                color: '#334155',
              },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.y).toLocaleString()}k ₫`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                font: { family: "'Be Vietnam Pro', sans-serif", size: 11 },
                color: '#475569',
              },
            },
            y: {
              beginAtZero: true,
              grid: { color: '#F1F5F9' },
              ticks: {
                font: { family: "'JetBrains Mono', monospace", size: 11 },
                color: '#64748B',
                callback: (val) => `${Number(val).toLocaleString()}k`,
              },
            },
          },
        },
      });
    }

    let doughnutChart: Chart | null = null;
    if (doughnutCanvasRef.current) {
      const counts = DIVISION_ORDER.map((d) => studentsByDiv.get(d) ?? 0);
      doughnutChart = new Chart(doughnutCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [
            {
              data: counts,
              backgroundColor: palette.doughnut,
              borderColor: '#FFFFFF',
              borderWidth: 2,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                pointStyle: 'circle',
                padding: 14,
                font: { family: "'Be Vietnam Pro', sans-serif", size: 12 },
                color: '#334155',
              },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.label}: ${ctx.parsed} ${t.charts.studentsUnit}`,
              },
            },
          },
        },
      });
    }

    return () => {
      barChart?.destroy();
      doughnutChart?.destroy();
    };
  }, [classes, students, tuitionPayments, timesheets, hideFinanceChart, financeDivisions?.join(','), theme, t]);

  if (hideFinanceChart) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">{t.charts.distributionTitle}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t.charts.distributionSubtitle}</p>
        </div>
        <div className="h-[260px] w-full max-w-md mx-auto">
          <canvas ref={doughnutCanvasRef} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">{t.charts.financeTitle}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t.charts.financeSubtitle}</p>
        </div>
        <div className="h-[260px] w-full">
          <canvas ref={barCanvasRef} />
        </div>
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">{t.charts.distributionTitle}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t.charts.distributionSubtitle}</p>
        </div>
        <div className="h-[260px] w-full">
          <canvas ref={doughnutCanvasRef} />
        </div>
      </div>
    </div>
  );
}
