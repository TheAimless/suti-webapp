import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import { createInitialGuestData, recomputeGuestAlerts } from './lib/guestMockData.ts';
import {
  downloadScoreXlsxTemplate,
  sanitizeCsvCell,
  type ScoreImportPayloadItem,
} from './lib/attendanceSpreadsheet.ts';
import { formatVnd, translations } from './i18n.ts';
import { ChartsPanel } from './components/ChartsPanel.tsx';
import { AssignmentsView } from './components/AssignmentsView.tsx';
import { AttendanceCalendar } from './components/AttendanceCalendar.tsx';
import { AttendanceImportModal } from './components/AttendanceImportModal.tsx';
import { SessionRollCallModal, type SessionRollCallEntry } from './components/SessionRollCallModal.tsx';
import { DatePickerInput } from './components/DatePickerInput.tsx';
import { TaOperationsPanel } from './components/TaOperationsPanel.tsx';
import { TestRankingsPanel } from './components/TestRankingsPanel.tsx';
import {
  ClassModal,
  StudentModal,
  TimesheetModal,
  TuitionModal,
  UploadAssignmentModal,
} from './components/Modals.tsx';
import type {
  AppTheme,
  AssignmentItem,
  BootstrapPayload,
  Division,
  DutyAttendanceStatus,
  Language,
  Role,
  Student,
  TaDutyLog,
  TimelinessStatus,
  TimesheetItem,
} from './types.ts';

type SectionKey =
  | 'overview'
  | 'students'
  | 'classes'
  | 'tuition'
  | 'alerts'
  | 'ta_ops'
  | 'test_rankings'
  | 'payroll'
  | 'assignments';

type ModalState =
  | { type: 'none' }
  | { type: 'student'; student: Student | null }
  | { type: 'class' }
  | { type: 'tuition' }
  | { type: 'attendance'; classId?: number; sessionDate?: string }
  | { type: 'attendance_import'; classId?: number; sessionDate?: string }
  | { type: 'timesheet' }
  | { type: 'upload' };

interface ToastMsg {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

const ROLE_VISIBLE_SECTIONS: Record<Role, SectionKey[]> = {
  manager: ['overview', 'students', 'classes', 'tuition', 'alerts', 'ta_ops', 'test_rankings', 'payroll', 'assignments'],
  branch_manager: ['overview', 'students', 'classes', 'tuition', 'alerts', 'ta_ops', 'test_rankings', 'payroll', 'assignments'],
  assistant: ['overview', 'students', 'classes', 'tuition', 'alerts', 'ta_ops', 'test_rankings', 'payroll', 'assignments'],
  teacher: ['overview', 'classes', 'alerts', 'test_rankings', 'payroll', 'assignments'],
  ta: ['overview', 'classes', 'tuition', 'alerts', 'test_rankings', 'payroll', 'assignments'],
};

const ALL_ROLES: Role[] = ['manager', 'branch_manager', 'assistant', 'teacher', 'ta'];

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem('suti_lang') === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });
  const t = translations[lang];

  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      return localStorage.getItem('suti_theme') === 'classic' ? 'classic' : 'suti';
    } catch {
      return 'suti';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const switchTheme = (next: AppTheme) => {
    setTheme(next);
    try {
      localStorage.setItem('suti_theme', next);
    } catch {
      // Ignore storage errors in restricted iframes
    }
  };

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [guestConfig, setGuestConfig] = useState<{ enableGuestMode: boolean; autoLoginGuest: boolean }>({
    enableGuestMode: import.meta.env.VITE_ENABLE_GUEST_MODE === 'true',
    autoLoginGuest: import.meta.env.VITE_AUTO_LOGIN_GUEST === 'true',
  });
  const [configReady, setConfigReady] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [guestFiles] = useState<Map<number, Blob>>(() => new Map());

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<SectionKey>('overview');
  const [viewRole, setViewRole] = useState<Role>('manager');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [alertsSubTab, setAlertsSubTab] = useState<'calendar' | 'hw_alerts' | 'renewal_1on1' | 'log'>('calendar');
  const [logDateFilter, setLogDateFilter] = useState<string>('');
  const [payrollDateFilter, setPayrollDateFilter] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [timesheetEdits, setTimesheetEdits] = useState<Record<number, { bonus: string; penalty: string }>>({});

  const pushToast = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const switchLang = (next: Language) => {
    setLang(next);
    try {
      localStorage.setItem('suti_lang', next);
    } catch {
      // Ignore storage errors in restricted iframes
    }
    document.documentElement.lang = next;
  };

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!active || !cfg) return;
        setGuestConfig({
          enableGuestMode: Boolean(cfg.enableGuestMode) || import.meta.env.VITE_ENABLE_GUEST_MODE === 'true',
          autoLoginGuest: Boolean(cfg.autoLoginGuest) || import.meta.env.VITE_AUTO_LOGIN_GUEST === 'true',
        });
      })
      .catch(() => {
        // Keep Vite env defaults
      })
      .finally(() => {
        if (active) setConfigReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      if (user) setIsGuest(false);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (authReady && configReady && !fbUser && guestConfig.enableGuestMode && guestConfig.autoLoginGuest) {
      setIsGuest(true);
    }
  }, [authReady, configReady, fbUser, guestConfig]);

  const fetchBootstrap = useCallback(async () => {
    if (isGuest) {
      setData((prev) => prev ?? createInitialGuestData());
      return;
    }
    setLoadingData(true);
    setLoadError(null);
    try {
      const res = await authFetch('/api/bootstrap');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to load workspace data.');
      }
      const payload: BootstrapPayload = await res.json();
      setData(payload);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to reach server.';
      setLoadError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [isGuest]);

  useEffect(() => {
    if (fbUser) {
      fetchBootstrap();
    } else if (isGuest) {
      setData((prev) => prev ?? createInitialGuestData());
    } else {
      setData(null);
    }
  }, [fbUser, isGuest, fetchBootstrap]);

  // Lookup maps
  const branchMap = useMemo(() => new Map((data?.branches ?? []).map((b) => [b.id, b])), [data?.branches]);
  const staffMap = useMemo(() => new Map((data?.staff ?? []).map((s) => [s.id, s])), [data?.staff]);
  const classMap = useMemo(() => new Map((data?.classes ?? []).map((c) => [c.id, c])), [data?.classes]);
  const studentMap = useMemo(() => new Map((data?.students ?? []).map((s) => [s.id, s])), [data?.students]);

  const selectedBranch = branchFilter !== 'all' ? branchMap.get(Number(branchFilter)) : undefined;
  const isTxOrBtlBranch = selectedBranch?.code === 'TX' || selectedBranch?.code === 'BTL';
  const isManagerView = viewRole === 'manager' || viewRole === 'branch_manager';
  const isAssistantView = viewRole === 'assistant';
  const isTaView = viewRole === 'ta';
  const isOnly1on1FinanceRole = isAssistantView || isTaView;
  const hideFinance =
    divisionFilter === 'math_science' ||
    (isManagerView && isTxOrBtlBranch) ||
    (isOnly1on1FinanceRole && divisionFilter !== 'all' && divisionFilter !== 'english_1on1');

  // Adjust visible section when switching role, branch, or division
  const allowedSections = useMemo(() => {
    const base = ROLE_VISIBLE_SECTIONS[viewRole];
    if (!hideFinance) return base;
    return base.filter((sec) => sec !== 'tuition' && sec !== 'payroll');
  }, [viewRole, hideFinance]);

  useEffect(() => {
    if (!allowedSections.includes(activeSection)) {
      setActiveSection('overview');
    }
  }, [allowedSections, activeSection]);

  // Lock branch filter to Thanh Xuan (TX) when previewing as Branch Manager if currently "all"
  useEffect(() => {
    if (viewRole === 'branch_manager' && branchFilter === 'all' && data?.branches.length) {
      const tx = data.branches.find((b) => b.code === 'TX') ?? data.branches.find((b) => b.code !== 'HQ');
      if (tx) setBranchFilter(String(tx.id));
    }
  }, [viewRole, branchFilter, data?.branches]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      pushToast(`${t.toasts.errorPrefix}${msg}`, 'error');
    } finally {
      setSigningIn(false);
    }
  };

  // Hierarchical Filtering (Year -> Division -> Branch)
  const filteredClasses = useMemo(() => {
    return (data?.classes ?? []).filter((c) => {
      if (yearFilter !== 'all' && c.academicYear !== yearFilter) return false;
      if (divisionFilter !== 'all' && c.division !== divisionFilter) return false;
      if (branchFilter !== 'all' && String(c.branchId) !== branchFilter) return false;
      return true;
    });
  }, [data?.classes, yearFilter, divisionFilter, branchFilter]);

  const filteredClassIds = useMemo(() => new Set(filteredClasses.map((c) => c.id)), [filteredClasses]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data?.students ?? []).filter((s) => {
      if (yearFilter !== 'all' && s.academicYear !== yearFilter) return false;
      if (branchFilter !== 'all' && String(s.branchId) !== branchFilter) return false;
      if (divisionFilter !== 'all') {
        const cls = s.classId ? classMap.get(s.classId) : undefined;
        if (!cls || cls.division !== divisionFilter) return false;
      }
      if (q) {
        const hit =
          s.fullName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          (s.parentName ?? '').toLowerCase().includes(q) ||
          (s.parentPhone ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [data?.students, yearFilter, branchFilter, divisionFilter, searchQuery, classMap]);

  const filteredStudentIds = useMemo(() => new Set(filteredStudents.map((s) => s.id)), [filteredStudents]);

  const filteredPayments = useMemo(() => {
    return (data?.tuitionPayments ?? []).filter((p) => {
      const cls = p.classId
        ? classMap.get(p.classId)
        : studentMap.get(p.studentId)?.classId
          ? classMap.get(studentMap.get(p.studentId)!.classId!)
          : undefined;
      if (cls?.division === 'math_science') return false;
      if (isOnly1on1FinanceRole && cls?.division !== 'english_1on1') return false;
      if (divisionFilter !== 'all' || branchFilter !== 'all' || yearFilter !== 'all') {
        if (p.classId && !filteredClassIds.has(p.classId)) return false;
        if (!p.classId && !filteredStudentIds.has(p.studentId)) return false;
      }
      return true;
    });
  }, [data?.tuitionPayments, isOnly1on1FinanceRole, divisionFilter, branchFilter, yearFilter, filteredClassIds, filteredStudentIds, classMap, studentMap]);

  const filteredAlerts = useMemo(() => {
    return (data?.homeworkAlerts ?? []).filter((a) => {
      if (branchFilter !== 'all' && String(a.branchId) !== branchFilter) return false;
      if (divisionFilter !== 'all' && a.division !== divisionFilter) return false;
      return true;
    });
  }, [data?.homeworkAlerts, branchFilter, divisionFilter]);

  const filteredAttendance = useMemo(() => {
    return (data?.attendance ?? []).filter((rec) => {
      if (divisionFilter !== 'all' || branchFilter !== 'all' || yearFilter !== 'all') {
        return filteredClassIds.has(rec.classId);
      }
      return true;
    });
  }, [data?.attendance, divisionFilter, branchFilter, yearFilter, filteredClassIds]);

  const filteredAttendanceLog = useMemo(() => {
    if (!logDateFilter) return filteredAttendance;
    return filteredAttendance.filter((rec) => rec.sessionDate === logDateFilter);
  }, [filteredAttendance, logDateFilter]);

  const attendanceDatesSet = useMemo(
    () => new Set(filteredAttendance.map((rec) => rec.sessionDate)),
    [filteredAttendance],
  );

  const filteredTimesheets = useMemo(() => {
    return (data?.timesheets ?? []).filter((ts) => {
      const cls = ts.classId ? classMap.get(ts.classId) : undefined;
      if (cls?.division === 'math_science') return false;
      if (isOnly1on1FinanceRole && cls?.division !== 'english_1on1') return false;
      if (divisionFilter !== 'all') {
        if (!ts.classId || !filteredClassIds.has(ts.classId)) return false;
      }
      if (branchFilter !== 'all') {
        const staffMember = staffMap.get(ts.userId);
        const matchesClass = cls && String(cls.branchId) === branchFilter;
        const matchesStaff = staffMember && String(staffMember.branchId) === branchFilter;
        if (!matchesClass && !matchesStaff) return false;
      }
      return true;
    });
  }, [data?.timesheets, isOnly1on1FinanceRole, divisionFilter, branchFilter, filteredClassIds, classMap, staffMap]);

  const filteredTaDutyLogs = useMemo(() => {
    return (data?.taDutyLogs ?? []).filter((log) => {
      const cls = log.classId ? classMap.get(log.classId) : undefined;
      const taMember = staffMap.get(log.taUserId);
      if (divisionFilter !== 'all') {
        if (!cls || cls.division !== divisionFilter) return false;
      }
      if (branchFilter !== 'all') {
        const matchesLogBranch = log.branchId && String(log.branchId) === branchFilter;
        const matchesClassBranch = cls && String(cls.branchId) === branchFilter;
        const matchesTaBranch = taMember && String(taMember.branchId) === branchFilter;
        if (!matchesLogBranch && !matchesClassBranch && !matchesTaBranch) return false;
      }
      return true;
    });
  }, [data?.taDutyLogs, divisionFilter, branchFilter, classMap, staffMap]);

  const visibleTimesheets = useMemo(() => {
    if (!payrollDateFilter) return filteredTimesheets;
    return filteredTimesheets.filter((ts) => ts.workDate === payrollDateFilter);
  }, [filteredTimesheets, payrollDateFilter]);

  const timesheetDatesSet = useMemo(
    () => new Set(filteredTimesheets.map((ts) => ts.workDate)),
    [filteredTimesheets],
  );

  const filteredAssignments = useMemo(() => {
    return (data?.assignments ?? []).filter((a) => {
      if (yearFilter !== 'all' && a.academicYear !== yearFilter) return false;
      if ((divisionFilter !== 'all' || branchFilter !== 'all') && a.classId) {
        return filteredClassIds.has(a.classId);
      }
      return true;
    });
  }, [data?.assignments, yearFilter, divisionFilter, branchFilter, filteredClassIds]);

  // KPI computations
  const kpis = useMemo(() => {
    const activeStudents = filteredStudents.filter((s) => s.status === 'active').length;
    const pendingLeave = filteredStudents.filter((s) => s.status === 'pending_leave').length;
    const lowSessionStudents = filteredStudents
      .filter((s) => s.status === 'active' && s.sessionsRemaining <= 3)
      .sort((a, b) => a.sessionsRemaining - b.sessionsRemaining);
    const renewal1on1Students = lowSessionStudents.filter((s) => {
      const cls = s.classId ? classMap.get(s.classId) : undefined;
      return cls?.division === 'english_1on1';
    });
    const collectedRevenue = filteredPayments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const pendingRevenue = filteredPayments
      .filter((p) => p.status !== 'paid')
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const totalPayroll = filteredTimesheets.reduce(
      (acc, ts) => acc + Math.max(0, ts.basePay + ts.bonus - ts.penalty),
      0,
    );
    const unapprovedShifts = filteredTimesheets.filter((ts) => !ts.approved).length;

    return {
      activeStudents,
      pendingLeave,
      lowSessionStudents,
      renewal1on1Students,
      collectedRevenue,
      pendingRevenue,
      totalPayroll,
      unapprovedShifts,
      hwAlertsCount: filteredAlerts.length,
    };
  }, [filteredStudents, filteredPayments, filteredTimesheets, filteredAlerts, classMap]);

  const handleCopyRenewalReminder = useCallback(
    async (stu: Student) => {
      const cls = stu.classId ? classMap.get(stu.classId) : undefined;
      const message =
        lang === 'vi'
          ? `Kính gửi phụ huynh ${stu.parentName || ''} (PH em ${stu.fullName}), SuTi Education xin thông báo gói học Tiếng Anh 1-1${cls ? ` (${cls.name})` : ''} của em hiện còn ${stu.sessionsRemaining} buổi. Phụ huynh vui lòng gia hạn gói học mới để đảm bảo lộ trình học tập liên tục cho con ạ. Trân trọng cảm ơn!`
          : `Dear ${stu.parentName || 'Parent'} (Parent of ${stu.fullName}), SuTi Education would like to let you know that ${stu.fullName} has ${stu.sessionsRemaining} session(s) remaining in their 1-on-1 English package${cls ? ` (${cls.name})` : ''}. Please renew soon to keep their learning schedule uninterrupted. Thank you!`;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
        } else {
          const area = document.createElement('textarea');
          area.value = message;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          document.body.removeChild(area);
        }
        pushToast(t.toasts.renewalMsgCopied);
      } catch {
        pushToast(`${t.toasts.errorPrefix}Unable to copy message.`, 'error');
      }
    },
    [classMap, lang, pushToast, t.toasts.errorPrefix, t.toasts.renewalMsgCopied],
  );

  const handleCreateTaDutyLog = async (payload: {
    taUserId: number;
    classId: number | null;
    branchId: number | null;
    dutyDate: string;
    shiftLabel: string;
    dutyStatus: DutyAttendanceStatus;
    journalStatus: TimelinessStatus;
    hwGradingStatus: TimelinessStatus;
    notes: string;
  }) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const newLog: TaDutyLog = {
          id: Math.max(0, ...(prev.taDutyLogs ?? []).map((l) => l.id)) + 1,
          taUserId: payload.taUserId,
          classId: payload.classId,
          branchId: payload.branchId,
          dutyDate: payload.dutyDate,
          shiftLabel: payload.shiftLabel,
          dutyStatus: payload.dutyStatus,
          journalStatus: payload.journalStatus,
          hwGradingStatus: payload.hwGradingStatus,
          notes: payload.notes || null,
          recordedBy: prev.currentUser.id,
        };
        return { ...prev, taDutyLogs: [newLog, ...(prev.taDutyLogs ?? [])] };
      });
      pushToast(t.toasts.taDutySaved);
      return;
    }

    const res = await authFetch('/api/ta-duty-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save TA duty log.');
    }
    pushToast(t.toasts.taDutySaved);
    await fetchBootstrap();
  };

  const handleUpdateTaDutyLog = async (
    id: number,
    patch: {
      dutyStatus?: DutyAttendanceStatus;
      journalStatus?: TimelinessStatus;
      hwGradingStatus?: TimelinessStatus;
    },
  ) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          taDutyLogs: (prev.taDutyLogs ?? []).map((l) => (l.id === id ? { ...l, ...patch } : l)),
        };
      });
      pushToast(t.toasts.taDutyUpdated);
      return;
    }

    try {
      const res = await authFetch(`/api/ta-duty-logs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update TA duty log.');
      }
      pushToast(t.toasts.taDutyUpdated);
      await fetchBootstrap();
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleDeleteTaDutyLog = async (id: number) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          taDutyLogs: (prev.taDutyLogs ?? []).filter((l) => l.id !== id),
        };
      });
      pushToast(t.toasts.taDutyDeleted);
      return;
    }

    try {
      const res = await authFetch(`/api/ta-duty-logs/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete TA duty log.');
      }
      pushToast(t.toasts.taDutyDeleted);
      await fetchBootstrap();
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  // API mutation handlers (with local fake-data handlers when in Guest Mode)
  const handleSaveStudent = async (payload: Record<string, unknown>, id?: number) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const nextStudents = id
          ? prev.students.map((s) => (s.id === id ? { ...s, ...payload } as Student : s))
          : [
              {
                id: Math.max(0, ...prev.students.map((s) => s.id)) + 1,
                studentCode: String(payload.studentCode || `ST-${Date.now().toString().slice(-4)}`),
                fullName: String(payload.fullName || ''),
                birthYear: payload.birthYear ? Number(payload.birthYear) : null,
                parentName: payload.parentName ? String(payload.parentName) : null,
                parentFb: payload.parentFb ? String(payload.parentFb) : null,
                parentPhone: payload.parentPhone ? String(payload.parentPhone) : null,
                parentEmail: payload.parentEmail ? String(payload.parentEmail) : null,
                academicYear: String(payload.academicYear || '2025-2026'),
                classId: payload.classId ? Number(payload.classId) : null,
                branchId: payload.branchId ? Number(payload.branchId) : null,
                startDate: payload.startDate ? String(payload.startDate) : new Date().toISOString().slice(0, 10),
                status: (payload.status as Student['status']) || 'active',
                leaveDate: null,
                sessionsRemaining: Number(payload.sessionsRemaining || 0),
                curriculumNotes: payload.curriculumNotes ? String(payload.curriculumNotes) : null,
              },
              ...prev.students,
            ];
        return {
          ...prev,
          students: nextStudents,
          homeworkAlerts: recomputeGuestAlerts(nextStudents, prev.classes, prev.branches, prev.attendance),
        };
      });
      pushToast(t.toasts.studentSaved);
      return;
    }

    try {
      const url = id ? `/api/students/${id}` : '/api/students';
      const method = id ? 'PATCH' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save student');
      }
      await fetchBootstrap();
      pushToast(t.toasts.studentSaved);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleDeleteStudent = async (id: number) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const nextStudents = prev.students.filter((s) => s.id !== id);
        return {
          ...prev,
          students: nextStudents,
          homeworkAlerts: recomputeGuestAlerts(nextStudents, prev.classes, prev.branches, prev.attendance),
        };
      });
      pushToast(t.toasts.studentDeleted);
      return;
    }

    try {
      const res = await authFetch(`/api/students/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete student');
      await fetchBootstrap();
      pushToast(t.toasts.studentDeleted);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleCreateClass = async (payload: Record<string, unknown>) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const nextClass = {
          id: Math.max(0, ...prev.classes.map((c) => c.id)) + 1,
          code: String(payload.code || '').toUpperCase(),
          name: String(payload.name || ''),
          academicYear: String(payload.academicYear || '2025-2026'),
          division: (payload.division as Division) || 'math_science',
          branchId: payload.branchId ? Number(payload.branchId) : null,
          teacherId: payload.teacherId ? Number(payload.teacherId) : null,
          taId: payload.taId ? Number(payload.taId) : null,
          scheduleInfo: payload.scheduleInfo ? String(payload.scheduleInfo) : null,
          feePerSession: Number(payload.feePerSession || 250000),
          openingDate: payload.openingDate ? String(payload.openingDate) : null,
          status: 'active',
        };
        return { ...prev, classes: [nextClass, ...prev.classes] };
      });
      pushToast(t.toasts.classCreated);
      return;
    }

    try {
      const res = await authFetch('/api/classes', { method: 'POST', body: JSON.stringify(payload) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create class');
      }
      await fetchBootstrap();
      pushToast(t.toasts.classCreated);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleCreateTuition = async (payload: Record<string, unknown>) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const fee = Number(payload.feePerSession || 0);
        const sessions = Number(payload.sessionsCount || 0);
        const discount = Math.max(0, Math.min(100, Number(payload.discountPercent || 0)));
        const totalAmount = Math.round(fee * sessions * (1 - discount / 100));
        const status = (payload.status as 'paid' | 'pending' | 'overdue') || 'paid';
        const studentId = Number(payload.studentId);
        const nextPayment = {
          id: Math.max(0, ...prev.tuitionPayments.map((p) => p.id)) + 1,
          studentId,
          classId: payload.classId ? Number(payload.classId) : null,
          feePerSession: fee,
          sessionsCount: sessions,
          discountPercent: discount,
          totalAmount,
          status,
          periodStart: payload.periodStart ? String(payload.periodStart) : null,
          paymentNotes: payload.paymentNotes ? String(payload.paymentNotes) : null,
          paidAt: new Date().toISOString(),
        };
        const nextStudents =
          status === 'paid'
            ? prev.students.map((s) =>
                s.id === studentId ? { ...s, sessionsRemaining: s.sessionsRemaining + sessions } : s,
              )
            : prev.students;
        return {
          ...prev,
          students: nextStudents,
          tuitionPayments: [nextPayment, ...prev.tuitionPayments],
        };
      });
      pushToast(t.toasts.tuitionRecorded);
      return;
    }

    try {
      const res = await authFetch('/api/tuition', { method: 'POST', body: JSON.stringify(payload) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to record payment');
      }
      await fetchBootstrap();
      pushToast(t.toasts.tuitionRecorded);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleMarkPaid = async (id: number) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const target = prev.tuitionPayments.find((p) => p.id === id);
        if (!target) return prev;
        const nextPayments = prev.tuitionPayments.map((p) =>
          p.id === id ? { ...p, status: 'paid' as const } : p,
        );
        const nextStudents =
          target.status !== 'paid'
            ? prev.students.map((s) =>
                s.id === target.studentId
                  ? { ...s, sessionsRemaining: s.sessionsRemaining + target.sessionsCount }
                  : s,
              )
            : prev.students;
        return { ...prev, students: nextStudents, tuitionPayments: nextPayments };
      });
      pushToast(t.toasts.tuitionMarkedPaid);
      return;
    }

    try {
      const res = await authFetch(`/api/tuition/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'paid' }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      await fetchBootstrap();
      pushToast(t.toasts.tuitionMarkedPaid);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleSubmitSessionRollCall = async (payload: {
    classId: number;
    sessionDate: string;
    entries: SessionRollCallEntry[];
  }) => {
    if (payload.entries.length === 0) return;

    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        let nextId = Math.max(0, ...prev.attendance.map((a) => a.id));
        const nextAttendance = [...prev.attendance];
        const sessionDeltaByStudent = new Map<number, number>();

        const isBillable = (status: 'present' | 'excused' | 'unexcused') =>
          status === 'present' || status === 'unexcused';

        for (const entry of payload.entries) {
          const existingIdx = nextAttendance.findIndex(
            (rec) =>
              rec.studentId === entry.studentId &&
              rec.classId === payload.classId &&
              rec.sessionDate === payload.sessionDate,
          );

          if (existingIdx >= 0) {
            const existing = nextAttendance[existingIdx];
            const prevBillable = isBillable(existing.attendanceStatus) ? 1 : 0;
            const nextBillable = isBillable(entry.attendanceStatus) ? 1 : 0;
            const delta = prevBillable - nextBillable;
            if (delta !== 0) {
              sessionDeltaByStudent.set(
                entry.studentId,
                (sessionDeltaByStudent.get(entry.studentId) ?? 0) + delta,
              );
            }
            nextAttendance[existingIdx] = {
              ...existing,
              attendanceStatus: entry.attendanceStatus,
              hwSubmitted: entry.hwSubmitted,
              notes: entry.notes.trim() || null,
            };
          } else {
            nextId += 1;
            if (isBillable(entry.attendanceStatus)) {
              sessionDeltaByStudent.set(
                entry.studentId,
                (sessionDeltaByStudent.get(entry.studentId) ?? 0) - 1,
              );
            }
            nextAttendance.unshift({
              id: nextId,
              studentId: entry.studentId,
              classId: payload.classId,
              sessionDate: payload.sessionDate,
              attendanceStatus: entry.attendanceStatus,
              hwSubmitted: entry.hwSubmitted,
              hwScore: null,
              testScore: null,
              notes: entry.notes.trim() || null,
              recordedBy: 1,
            });
          }
        }

        const nextStudents = prev.students.map((s) => {
          const delta = sessionDeltaByStudent.get(s.id) ?? 0;
          return delta !== 0
            ? { ...s, sessionsRemaining: Math.max(0, s.sessionsRemaining + delta) }
            : s;
        });

        nextAttendance.sort((a, b) => {
          if (a.sessionDate !== b.sessionDate) return b.sessionDate.localeCompare(a.sessionDate);
          return b.id - a.id;
        });

        return {
          ...prev,
          students: nextStudents,
          attendance: nextAttendance,
          homeworkAlerts: recomputeGuestAlerts(nextStudents, prev.classes, prev.branches, nextAttendance),
        };
      });
      pushToast(`${t.toasts.attendanceImported} (${payload.entries.length})`);
      return;
    }

    try {
      const res = await authFetch('/api/attendance/session', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save class attendance');
      }
      const result = await res.json();
      await fetchBootstrap();
      pushToast(`${t.toasts.attendanceImported} (${result.savedCount ?? payload.entries.length})`);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleImportScores = async (records: ScoreImportPayloadItem[]) => {
    if (records.length === 0) return;

    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        let nextId = Math.max(0, ...prev.attendance.map((a) => a.id));
        const nextAttendance = [...prev.attendance];

        for (const item of records) {
          const existingIdx = nextAttendance.findIndex(
            (rec) =>
              rec.studentId === item.studentId &&
              rec.classId === item.classId &&
              rec.sessionDate === item.sessionDate,
          );

          if (existingIdx >= 0) {
            const existing = nextAttendance[existingIdx];
            nextAttendance[existingIdx] = {
              ...existing,
              hwScore: item.hwScore !== null ? item.hwScore : existing.hwScore,
              testScore: item.testScore !== null ? item.testScore : existing.testScore,
              notes: item.notes.trim() ? item.notes.trim() : existing.notes,
            };
          } else {
            nextId += 1;
            nextAttendance.unshift({
              id: nextId,
              studentId: item.studentId,
              classId: item.classId,
              sessionDate: item.sessionDate,
              attendanceStatus: 'present',
              hwSubmitted: item.hwScore === null ? true : item.hwScore > 0,
              hwScore: item.hwScore,
              testScore: item.testScore,
              notes: item.notes.trim() || null,
              recordedBy: 1,
            });
          }
        }

        nextAttendance.sort((a, b) => {
          if (a.sessionDate !== b.sessionDate) return b.sessionDate.localeCompare(a.sessionDate);
          return b.id - a.id;
        });

        return {
          ...prev,
          attendance: nextAttendance,
          homeworkAlerts: recomputeGuestAlerts(prev.students, prev.classes, prev.branches, nextAttendance),
        };
      });
      pushToast(`${t.toasts.scoresImported} (${records.length})`);
      return;
    }

    try {
      const res = await authFetch('/api/scores/import', {
        method: 'POST',
        body: JSON.stringify({ records }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit scores');
      }
      const result = await res.json();
      await fetchBootstrap();
      pushToast(`${t.toasts.scoresImported} (${result.totalCount ?? records.length})`);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleDownloadClassTemplate = async (classId: number, sessionDate: string) => {
    if (!data) return;
    try {
      await downloadScoreXlsxTemplate({
        students: data.students,
        classes: data.classes,
        existingAttendance: data.attendance,
        classId,
        sessionDate,
        lang,
      });
      pushToast(t.toasts.templateDownloaded);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleCreateTimesheet = async (payload: Record<string, unknown>) => {
    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        const nextTs: TimesheetItem = {
          id: Math.max(0, ...prev.timesheets.map((item) => item.id)) + 1,
          userId: Number(payload.userId),
          classId: payload.classId ? Number(payload.classId) : null,
          studentId: payload.studentId ? Number(payload.studentId) : null,
          workDate: String(payload.workDate),
          durationMinutes: Number(payload.durationMinutes || 90),
          basePay: Number(payload.basePay || 0),
          bonus: Number(payload.bonus || 0),
          penalty: Number(payload.penalty || 0),
          approved: false,
          notes: payload.notes ? String(payload.notes) : null,
        };
        return { ...prev, timesheets: [nextTs, ...prev.timesheets] };
      });
      pushToast(t.toasts.timesheetSaved);
      return;
    }

    try {
      const res = await authFetch('/api/timesheets', { method: 'POST', body: JSON.stringify(payload) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save timesheet');
      }
      await fetchBootstrap();
      pushToast(t.toasts.timesheetSaved);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleSaveTimesheetRow = async (ts: TimesheetItem, overrideApproved?: boolean) => {
    const edited = timesheetEdits[ts.id];
    const bonus = edited !== undefined ? Number(edited.bonus || 0) : ts.bonus;
    const penalty = edited !== undefined ? Number(edited.penalty || 0) : ts.penalty;
    const approved = overrideApproved !== undefined ? overrideApproved : ts.approved;

    if (isGuest) {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          timesheets: prev.timesheets.map((row) =>
            row.id === ts.id ? { ...row, bonus, penalty, approved } : row,
          ),
        };
      });
      setTimesheetEdits((prev) => {
        const copy = { ...prev };
        delete copy[ts.id];
        return copy;
      });
      pushToast(t.toasts.timesheetUpdated);
      return;
    }

    try {
      const res = await authFetch(`/api/timesheets/${ts.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ bonus, penalty, approved }),
      });
      if (!res.ok) throw new Error('Failed to update timesheet');
      setTimesheetEdits((prev) => {
        const copy = { ...prev };
        delete copy[ts.id];
        return copy;
      });
      await fetchBootstrap();
      pushToast(t.toasts.timesheetUpdated);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleUploadAssignment = async (formData: FormData) => {
    if (isGuest) {
      const file = formData.get('file');
      if (!(file instanceof File)) return;
      setData((prev) => {
        if (!prev) return prev;
        const nextId = Math.max(0, ...prev.assignments.map((a) => a.id)) + 1;
        guestFiles.set(nextId, file);
        const nextItem: AssignmentItem = {
          id: nextId,
          classId: formData.get('classId') ? Number(formData.get('classId')) : null,
          uploadedBy: 1,
          title: String(formData.get('title') || file.name),
          academicYear: String(formData.get('academicYear') || '2025-2026'),
          subjectTag: formData.get('subjectTag') ? String(formData.get('subjectTag')) : null,
          gradeTag: formData.get('gradeTag') ? String(formData.get('gradeTag')) : null,
          weekUnit: formData.get('weekUnit') ? String(formData.get('weekUnit')) : null,
          version: String(formData.get('version') || 'v1'),
          lessonDate: formData.get('lessonDate') ? String(formData.get('lessonDate')) : null,
          originalFilename: file.name,
          storedFilename: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, assignments: [nextItem, ...prev.assignments] };
      });
      pushToast(t.toasts.materialUploaded);
      return;
    }

    try {
      const res = await authFetch('/api/assignments', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Upload failed');
      }
      await fetchBootstrap();
      pushToast(t.toasts.materialUploaded);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
      throw error;
    }
  };

  const handleDownloadAssignment = async (item: AssignmentItem) => {
    if (isGuest) {
      const blob =
        guestFiles.get(item.id) ??
        new Blob(
          [`SuTi Education Demo Material\nTitle: ${item.title}\nFile: ${item.originalFilename}\nLesson Date: ${item.lessonDate || ''}\n`],
          { type: 'text/plain;charset=utf-8' },
        );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }

    try {
      const res = await authFetch(`/api/assignments/${item.id}/download`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  const handleDeleteAssignment = async (id: number) => {
    if (isGuest) {
      guestFiles.delete(id);
      setData((prev) => (prev ? { ...prev, assignments: prev.assignments.filter((a) => a.id !== id) } : prev));
      pushToast(t.toasts.materialDeleted);
      return;
    }

    try {
      const res = await authFetch(`/api/assignments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchBootstrap();
      pushToast(t.toasts.materialDeleted);
    } catch (error) {
      pushToast(`${t.toasts.errorPrefix}${error instanceof Error ? error.message : 'Error'}`, 'error');
    }
  };

  // Real CSV Export for Missing Homework Alerts (UTF-8 BOM for Vietnamese Excel compatibility)
  const handleExportAlertsCsv = () => {
    const headers =
      lang === 'vi'
        ? ['Ma HS', 'Ho ten', 'Lop', 'Chi nhanh', 'Phu huynh', 'SDT Phu huynh', 'So buoi thieu BTVN lien tiep', 'Buoi gan nhat', 'Muc canh bao']
        : ['Student Code', 'Student Name', 'Class', 'Branch', 'Parent Name', 'Parent Phone', 'Consecutive Missed HW', 'Last Session', 'Severity'];

    const rows = filteredAlerts.map((a) => [
      a.studentCode,
      a.studentName,
      a.className,
      a.branchCode,
      a.parentName ?? '',
      a.parentPhone ?? '',
      a.consecutiveMissed,
      a.lastSessionDate,
      a.severity === 'critical' ? t.alerts.critical : t.alerts.warning,
    ]);

    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `suti-homework-alerts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast(t.toasts.csvExported);
  };

  const renderThemeSwitcher = () => (
    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
      <button
        type="button"
        onClick={() => switchTheme('suti')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          theme === 'suti' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-xs bg-[#5FA542]" />
          <span className="w-2 h-2 rounded-xs bg-[#F27F12]" />
        </span>
        {t.themeSuti}
      </button>
      <button
        type="button"
        onClick={() => switchTheme('classic')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          theme === 'classic' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span className="w-2 h-2 rounded-xs bg-[#1D4ED8]" aria-hidden="true" />
        {t.themeClassic}
      </button>
    </div>
  );

  // Auth & Config Loading Gate
  if (!authReady || !configReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <p className="text-sm text-slate-500">{t.empty.loading}</p>
      </div>
    );
  }

  // Sign-In Screen
  if (!fbUser && !isGuest) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col">
        <div className="h-[3px] w-full brand-top-rule" />
        <header className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-brand-mark flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {t.brand}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {renderThemeSwitcher()}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => switchLang('vi')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'vi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
            <div className="w-11 h-11 rounded-lg bg-brand-soft text-brand flex items-center justify-center mb-5">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 leading-snug">{t.signInTitle}</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{t.signInSubtitle}</p>

            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="mt-6 w-full py-2.5 px-4 text-sm font-medium btn-brand disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {signingIn ? t.signingIn : t.signInButton}
            </button>

            {guestConfig.enableGuestMode && (
              <button
                type="button"
                onClick={() => setIsGuest(true)}
                className="mt-3 w-full py-2.5 px-4 text-sm font-medium btn-secondary-outline rounded-lg transition-colors cursor-pointer"
              >
                {t.guestButton}
              </button>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap gap-x-2 gap-y-1">
              <span>{t.divisions.math_science}</span>
              <span aria-hidden="true">·</span>
              <span>{t.divisions.english_online}</span>
              <span aria-hidden="true">·</span>
              <span>{t.divisions.english_offline}</span>
              <span aria-hidden="true">·</span>
              <span>{t.divisions.english_1on1}</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const navItems: { key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { key: 'students', label: t.nav.students, icon: Users },
    { key: 'classes', label: t.nav.classes, icon: BookOpen },
    { key: 'tuition', label: t.nav.tuition, icon: CreditCard },
    { key: 'alerts', label: t.nav.alerts, icon: AlertTriangle },
    { key: 'ta_ops', label: t.nav.ta_ops, icon: ClipboardCheck },
    { key: 'test_rankings', label: t.nav.test_rankings, icon: Award },
    { key: 'payroll', label: t.nav.payroll, icon: Clock },
    { key: 'assignments', label: t.nav.assignments, icon: FileText },
  ];

  const canManageAll = viewRole === 'manager' || viewRole === 'branch_manager';
  const canEditStudents = canManageAll || viewRole === 'assistant';
  const canManageTuition = canManageAll || viewRole === 'assistant';
  const canEditTaOps = canManageAll || viewRole === 'assistant';
  const canApprovePayroll = canManageAll;

  const primaryAction = () => {
    if (activeSection === 'students' && canEditStudents) {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'student', student: null })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.addStudent}
        </button>
      );
    }
    if (activeSection === 'classes' && canManageAll) {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'class' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.addClass}
        </button>
      );
    }
    if (activeSection === 'tuition' && canManageTuition) {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'tuition' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.recordPayment}
        </button>
      );
    }
    if (activeSection === 'alerts') {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'attendance' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.logAttendance}
        </button>
      );
    }
    if (activeSection === 'test_rankings') {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'attendance_import' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          {t.actions.submitScores}
        </button>
      );
    }
    if (activeSection === 'payroll') {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'timesheet' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.logTimesheet}
        </button>
      );
    }
    if (activeSection === 'assignments') {
      return (
        <button
          type="button"
          onClick={() => setModal({ type: 'upload' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.actions.uploadMaterial}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => fetchBootstrap()}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
        {t.actions.refresh}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <div className="h-[3px] w-full brand-top-rule shrink-0" />
      <div className="flex-1 flex min-h-0">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-brand-mark flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 truncate">
              {t.brand}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Role View Switcher */}
        <div className="px-4 py-4 border-b border-slate-100">
          <label className="block text-xs font-medium text-slate-500 mb-1.5">
            {t.roleLabel}
          </label>
          <select
            value={viewRole}
            onChange={(e) => setViewRole(e.target.value as Role)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus-brand"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {t.roles[r]}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => allowedSections.includes(item.key))
            .map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-soft text-brand'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand-vivid' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.key === 'alerts' && kpis.hwAlertsCount + kpis.renewal1on1Students.length > 0 && (
                    <span className="text-xs font-mono-num font-semibold text-brand-secondary">
                      {kpis.hwAlertsCount + kpis.renewal1on1Students.length}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {isGuest ? t.guestName : (fbUser?.displayName || data?.currentUser.fullName || fbUser?.email)}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {isGuest ? t.guestSubtitle : fbUser?.email}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isGuest) {
                  setIsGuest(false);
                  setData(null);
                } else {
                  logOut();
                }
              }}
              title={isGuest ? t.exitGuest : t.signOut}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-500 hover:text-slate-900 cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">{t.brand}</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{t.nav[activeSection]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Theme Switcher */}
            <div className="hidden md:block">{renderThemeSwitcher()}</div>
            {/* Instant VI | EN Language Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => switchLang('vi')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'vi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>
            {primaryAction()}
          </div>
        </header>

        {/* Hierarchical Filter Bar */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus-brand"
            >
              <option value="all">{t.filters.allYears}</option>
              <option value="2025-2026">2025-2026</option>
              <option value="2026-2027">2026-2027</option>
            </select>

            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus-brand"
            >
              <option value="all">{t.filters.allDivisions}</option>
              <option value="math_science">{t.divisions.math_science}</option>
              <option value="english_online">{t.divisions.english_online}</option>
              <option value="english_offline">{t.divisions.english_offline}</option>
              <option value="english_1on1">{t.divisions.english_1on1}</option>
            </select>

            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus-brand"
            >
              {viewRole !== 'branch_manager' && <option value="all">{t.filters.allBranches}</option>}
              {(data?.branches ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'vi' ? b.name : b.nameEn}
                </option>
              ))}
            </select>

            {viewRole === 'branch_manager' && (
              <span className="text-xs text-slate-500">{t.filters.branchLockedNote}</span>
            )}
            {isAssistantView && (
              <span className="text-xs text-slate-500">{t.filters.assistant1on1Note}</span>
            )}
            {isTaView && (
              <span className="text-xs text-slate-500">{t.filters.ta1on1Note}</span>
            )}
          </div>
          <div className="md:hidden">{renderThemeSwitcher()}</div>
        </div>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto space-y-6">
          {loadError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <span className="text-sm text-red-700">{loadError}</span>
              <button
                type="button"
                onClick={fetchBootstrap}
                className="text-xs font-medium text-red-700 underline cursor-pointer"
              >
                {t.actions.refresh}
              </button>
            </div>
          )}

          {loadingData && !data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse" />
              ))}
            </div>
          ) : null}

          {/* SECTION 1: OVERVIEW */}
          {data && activeSection === 'overview' && (
            <>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${hideFinance ? 'lg:grid-cols-2' : 'lg:grid-cols-4'} gap-4`}
              >
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">{t.kpi.activeStudents}</div>
                  <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
                    {kpis.activeStudents}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 font-mono-num">
                    {kpis.pendingLeave} {t.kpi.pendingLeaveSub}
                  </div>
                </div>

                {!hideFinance && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs font-medium text-slate-500">{t.kpi.collectedRevenue}</div>
                    <div className="mt-2 text-2xl font-bold font-mono-num text-brand">
                      {formatVnd(kpis.collectedRevenue, lang)}
                    </div>
                    <div className="mt-1.5 text-xs text-brand-secondary font-mono-num">
                      {formatVnd(kpis.pendingRevenue, lang)} {t.kpi.pendingOverdueSub}
                    </div>
                  </div>
                )}

                {!hideFinance && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs font-medium text-slate-500">{t.kpi.monthlyPayroll}</div>
                    <div className="mt-2 text-2xl font-bold font-mono-num text-slate-900">
                      {formatVnd(kpis.totalPayroll, lang)}
                    </div>
                    <div className="mt-1.5 text-xs text-brand-secondary font-mono-num">
                      {kpis.unapprovedShifts} {t.kpi.unapprovedShiftsSub}
                    </div>
                  </div>
                )}

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">{t.kpi.operationalAlerts}</div>
                  <div className={`mt-2 text-2xl font-bold font-mono-num ${kpis.hwAlertsCount > 0 ? 'text-brand-secondary' : 'text-brand'}`}>
                    {kpis.hwAlertsCount}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 font-mono-num">
                    {kpis.renewal1on1Students.length > 0 ? (
                      <span className="text-brand-secondary font-medium">
                        {kpis.renewal1on1Students.length} {t.alerts.renewal1on1KpiSub}
                      </span>
                    ) : (
                      <>
                        {kpis.lowSessionStudents.length} {t.kpi.lowSessionsSub}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <ChartsPanel
                classes={filteredClasses}
                students={filteredStudents}
                tuitionPayments={filteredPayments}
                timesheets={filteredTimesheets}
                hideFinanceChart={hideFinance}
                financeDivisions={isOnly1on1FinanceRole ? ['english_1on1'] : undefined}
                theme={theme}
                t={t}
              />

              {/* Actionable Operational Watchlist */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{t.tabs.hwAlerts}</h3>
                    <button
                      type="button"
                      onClick={() => setActiveSection('alerts')}
                      className="text-xs font-medium text-brand hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {t.nav.alerts} →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {filteredAlerts.length === 0 ? (
                      <p className="p-5 text-xs text-slate-500">{t.alerts.noAlerts}</p>
                    ) : (
                      filteredAlerts.slice(0, 5).map((alert) => (
                        <div key={alert.studentId} className="px-5 py-3.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {alert.studentName}{' '}
                              <span className="text-xs font-mono-num text-slate-400">· {alert.studentCode}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 truncate">
                              {alert.className} · {alert.parentPhone || '—'}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-mono-num font-semibold whitespace-nowrap ${
                              alert.severity === 'critical' ? 'text-red-600' : 'text-brand-secondary'
                            }`}
                          >
                            {alert.consecutiveMissed} {t.alerts.missedSessionsUnit}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {divisionFilter === 'english_1on1' ? t.alerts.renewal1on1Title : t.alerts.lowSessionTitle}
                    </h3>
                    <div className="flex items-center gap-3 shrink-0">
                      {kpis.renewal1on1Students.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSection('alerts');
                            setAlertsSubTab('renewal_1on1');
                          }}
                          className="text-xs font-medium text-brand-secondary hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {t.alerts.renewal1on1Badge} ({kpis.renewal1on1Students.length}) →
                        </button>
                      )}
                      {canManageAll && !hideFinance && (
                        <button
                          type="button"
                          onClick={() => setActiveSection('tuition')}
                          className="text-xs font-medium text-brand hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {t.actions.recordPayment} →
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {kpis.lowSessionStudents.length === 0 ? (
                      <p className="p-5 text-xs text-slate-500">
                        {divisionFilter === 'english_1on1' ? t.alerts.renewal1on1Empty : t.alerts.noLowSessions}
                      </p>
                    ) : (
                      kpis.lowSessionStudents.slice(0, 5).map((stu) => {
                        const cls = stu.classId ? classMap.get(stu.classId) : undefined;
                        const is1on1Renewal = cls?.division === 'english_1on1';
                        return (
                          <div key={stu.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">
                                {stu.fullName}{' '}
                                <span className="text-xs font-mono-num text-slate-400">· {stu.studentCode}</span>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5 truncate">
                                {cls ? `${cls.code} · ${t.divisions[cls.division]}` : '—'}
                                {is1on1Renewal && (stu.parentName || stu.parentPhone)
                                  ? ` · ${stu.parentName || ''}${stu.parentPhone ? ` (${stu.parentPhone})` : ''}`
                                  : ''}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={`text-xs font-mono-num font-semibold whitespace-nowrap ${
                                  stu.sessionsRemaining <= 2 ? 'text-red-600' : 'text-amber-700'
                                }`}
                              >
                                {stu.sessionsRemaining} {t.alerts.sessionsRemainingUnit}
                              </span>
                              {is1on1Renewal && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyRenewalReminder(stu)}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-secondary hover:underline cursor-pointer whitespace-nowrap"
                                >
                                  <Copy className="w-3 h-3" />
                                  {t.alerts.renewal1on1Badge}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Assistant / Manager Quick TA Duty & Timeliness Summary Card */}
              {canEditTaOps && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-brand" />
                      <h3 className="text-sm font-semibold text-slate-900">{t.taOps.overviewCardTitle}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 font-mono-num">
                      <span>
                        {t.taOps.totalShiftsMonth}:{' '}
                        <strong className="text-brand">
                          {filteredTaDutyLogs.filter((l) => l.dutyStatus !== 'absent').length} {t.taOps.shiftsUnit}
                        </strong>
                      </span>
                      <span>
                        {t.taOps.journalCol}:{' '}
                        <strong className="text-emerald-700">
                          {filteredTaDutyLogs.filter((l) => l.journalStatus === 'on_time').length}
                        </strong>{' '}
                        {t.taOps.onTime} /{' '}
                        <strong className="text-red-600">
                          {filteredTaDutyLogs.filter((l) => l.journalStatus === 'late').length}
                        </strong>{' '}
                        {t.taOps.late}
                      </span>
                      <span>
                        {t.taOps.hwGradingCol}:{' '}
                        <strong className="text-emerald-700">
                          {filteredTaDutyLogs.filter((l) => l.hwGradingStatus === 'on_time').length}
                        </strong>{' '}
                        {t.taOps.onTime} /{' '}
                        <strong className="text-red-600">
                          {filteredTaDutyLogs.filter((l) => l.hwGradingStatus === 'late').length}
                        </strong>{' '}
                        {t.taOps.late}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('ta_ops')}
                    className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap self-start sm:self-center"
                  >
                    {t.taOps.viewAllLink}
                  </button>
                </div>
              )}

              {/* Top Test Results & Student Rankings Summary Card */}
              {(() => {
                const testBuckets = new Map<number, number[]>();
                for (const rec of filteredAttendance) {
                  if (rec.testScore === null || rec.testScore === undefined) continue;
                  const arr = testBuckets.get(rec.studentId) ?? [];
                  arr.push(rec.testScore);
                  testBuckets.set(rec.studentId, arr);
                }
                const topRanked = Array.from(testBuckets.entries())
                  .map(([stuId, scores]) => ({
                    student: studentMap.get(stuId),
                    avg: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10,
                    count: scores.length,
                  }))
                  .filter((item): item is { student: Student; avg: number; count: number } => Boolean(item.student))
                  .sort((a, b) => b.avg - a.avg)
                  .slice(0, 3);

                return (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-brand-secondary shrink-0" />
                        <h3 className="text-sm font-semibold text-slate-900">{t.testRankings.overviewCardTitle}</h3>
                      </div>
                      {topRanked.length === 0 ? (
                        <p className="text-xs text-slate-500">{t.testRankings.noTestResults}</p>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                          {topRanked.map((entry, idx) => (
                            <span key={entry.student.id} className="inline-flex items-center gap-1.5">
                              <strong className={`font-mono-num ${idx === 0 ? 'text-brand-secondary' : 'text-brand'}`}>
                                #{idx + 1}
                              </strong>
                              <span className="font-medium text-slate-800">{entry.student.fullName}</span>
                              <span className="font-mono-num font-bold text-slate-900">{entry.avg.toFixed(1)}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('test_rankings')}
                      className="text-xs font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                    >
                      {t.testRankings.viewAllLink}
                    </button>
                  </div>
                );
              })()}
            </>
          )}

          {/* SECTION 2: STUDENTS */}
          {data && activeSection === 'students' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.filters.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus-brand"
                  />
                </div>
                <span className="text-xs font-mono-num text-slate-500">
                  {filteredStudents.length} {t.charts.studentsUnit}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">{t.tables.studentCode}</th>
                      <th className="py-3 px-4">{t.tables.studentName}</th>
                      <th className="py-3 px-4">{t.tables.parentContact}</th>
                      <th className="py-3 px-4">{t.tables.classDivision}</th>
                      <th className="py-3 px-4">{t.tables.branch}</th>
                      <th className="py-3 px-4 text-right">{t.tables.sessionsLeft}</th>
                      <th className="py-3 px-4">{t.tables.status}</th>
                      {canEditStudents && <th className="py-3 px-4 text-right">{t.tables.actions}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                          {t.empty.noRecords}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((stu) => {
                        const cls = stu.classId ? classMap.get(stu.classId) : undefined;
                        const br = stu.branchId ? branchMap.get(stu.branchId) : undefined;
                        return (
                          <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 font-mono-num text-xs font-medium text-slate-600 whitespace-nowrap">
                              {stu.studentCode}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{stu.fullName}</div>
                              <div className="text-xs text-slate-500">
                                {stu.birthYear || '—'} · {stu.academicYear}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-slate-800">{stu.parentName || '—'}</div>
                              <div className="text-xs font-mono-num text-slate-500">
                                {stu.parentPhone || '—'}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              {cls ? (
                                <>
                                  <div className="font-medium text-slate-800">{cls.code}</div>
                                  <div className="text-xs text-slate-500">{t.divisions[cls.division]}</div>
                                </>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {br ? br.code : '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num font-semibold">
                              <span className={stu.sessionsRemaining <= 3 ? 'text-red-600' : 'text-slate-900'}>
                                {stu.sessionsRemaining}
                              </span>
                              {stu.status === 'active' &&
                                stu.sessionsRemaining <= 3 &&
                                cls?.division === 'english_1on1' && (
                                  <div className="mt-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyRenewalReminder(stu)}
                                      className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-brand-secondary hover:underline cursor-pointer whitespace-nowrap"
                                    >
                                      <Copy className="w-3 h-3" />
                                      {t.alerts.renewal1on1Badge}
                                    </button>
                                  </div>
                                )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                              <span
                                className={
                                  stu.status === 'active'
                                    ? 'text-emerald-700'
                                    : stu.status === 'pending_leave'
                                      ? 'text-amber-700'
                                      : 'text-slate-400'
                                }
                              >
                                {t.studentStatuses[stu.status]}
                              </span>
                            </td>
                            {canEditStudents && (
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setModal({ type: 'student', student: stu })}
                                    className="p-1.5 text-slate-500 hover-brand-soft rounded-md transition-colors cursor-pointer"
                                    aria-label={t.actions.edit}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  {canManageAll && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStudent(stu.id)}
                                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                      aria-label={t.actions.delete}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 3: CLASSES */}
          {data && activeSection === 'classes' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">{t.tables.classCode}</th>
                      <th className="py-3 px-4">{t.tables.className}</th>
                      <th className="py-3 px-4">{t.tables.branch}</th>
                      <th className="py-3 px-4">{t.tables.teacherTa}</th>
                      <th className="py-3 px-4">{t.tables.schedule}</th>
                      <th className="py-3 px-4 text-right">{t.tables.feePerSession}</th>
                      <th className="py-3 px-4 text-right">{t.tables.enrolled}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredClasses.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                          {t.empty.noRecords}
                        </td>
                      </tr>
                    ) : (
                      filteredClasses.map((cls) => {
                        const br = cls.branchId ? branchMap.get(cls.branchId) : undefined;
                        const teacher = cls.teacherId ? staffMap.get(cls.teacherId) : undefined;
                        const ta = cls.taId ? staffMap.get(cls.taId) : undefined;
                        const enrolled = data.students.filter((s) => s.classId === cls.id && s.status !== 'left').length;
                        return (
                          <tr key={cls.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 font-mono-num text-xs font-semibold text-brand whitespace-nowrap">
                              {cls.code}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{cls.name}</div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {t.divisions[cls.division]} · {cls.academicYear}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {br ? (lang === 'vi' ? br.name : br.nameEn) : '—'}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">
                              <div>{teacher ? teacher.fullName : '—'}</div>
                              {ta && <div className="text-slate-500 mt-0.5">TA: {ta.fullName}</div>}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {cls.scheduleInfo || '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num text-slate-900 whitespace-nowrap">
                              {formatVnd(cls.feePerSession, lang)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                              {enrolled}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: TUITION & FINANCE */}
          {data && activeSection === 'tuition' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">{t.tables.studentName}</th>
                      <th className="py-3 px-4">{t.tables.classDivision}</th>
                      <th className="py-3 px-4">{t.tables.period}</th>
                      <th className="py-3 px-4 text-right">{t.tables.feePerSession}</th>
                      <th className="py-3 px-4 text-right">{t.tables.sessions}</th>
                      <th className="py-3 px-4 text-right">{t.tables.discount}</th>
                      <th className="py-3 px-4 text-right">{t.tables.totalAmount}</th>
                      <th className="py-3 px-4">{t.tables.status}</th>
                      <th className="py-3 px-4 text-right">{t.tables.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-xs text-slate-500">
                          {t.empty.noRecords}
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((p) => {
                        const stu = studentMap.get(p.studentId);
                        const cls = p.classId ? classMap.get(p.classId) : undefined;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{stu?.fullName ?? `#${p.studentId}`}</div>
                              <div className="text-xs font-mono-num text-slate-500">{stu?.studentCode}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-slate-800">{cls?.code ?? '—'}</div>
                              <div className="text-xs text-slate-500">
                                {cls ? t.divisions[cls.division] : '—'}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                              {p.periodStart || '—'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-700 whitespace-nowrap">
                              {formatVnd(p.feePerSession, lang)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num text-slate-800">
                              {p.sessionsCount}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                              {p.discountPercent}%
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                              {formatVnd(p.totalAmount, lang)}
                            </td>
                            <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                              <span
                                className={
                                  p.status === 'paid'
                                    ? 'text-emerald-700'
                                    : p.status === 'overdue'
                                      ? 'text-red-600'
                                      : 'text-amber-700'
                                }
                              >
                                {t.paymentStatuses[p.status]}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {p.status !== 'paid' && canManageAll ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkPaid(p.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  {t.actions.markPaid}
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 5: ATTENDANCE & OPERATIONAL ALERTS */}
          {data && activeSection === 'alerts' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setAlertsSubTab('calendar')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      alertsSubTab === 'calendar'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.tabs.sessionCalendar}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertsSubTab('hw_alerts')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      alertsSubTab === 'hw_alerts'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.tabs.hwAlerts} ({filteredAlerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertsSubTab('renewal_1on1')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      alertsSubTab === 'renewal_1on1'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.tabs.renewal1on1} ({kpis.renewal1on1Students.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertsSubTab('log')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      alertsSubTab === 'log'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.tabs.attendanceLog} ({filteredAttendance.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {alertsSubTab === 'log' && (
                    <div className="w-44">
                      <DatePickerInput
                        value={logDateFilter}
                        onChange={setLogDateFilter}
                        lang={lang}
                        compact
                        allowClear
                        placeholder={t.calendar.allDates}
                        todayLabel={t.actions.today}
                        clearLabel={t.actions.clearDate}
                        highlightedDates={attendanceDatesSet}
                      />
                    </div>
                  )}

                  {alertsSubTab === 'hw_alerts' && (
                    <button
                      type="button"
                      onClick={handleExportAlertsCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t.actions.exportCsv}
                    </button>
                  )}

                  {(alertsSubTab === 'hw_alerts' || alertsSubTab === 'log') && (
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'attendance_import' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium btn-secondary-outline rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {t.actions.importAttendance}
                    </button>
                  )}
                </div>
              </div>

              {alertsSubTab === 'calendar' ? (
                <AttendanceCalendar
                  attendance={filteredAttendance}
                  classes={filteredClasses}
                  students={filteredStudents}
                  lang={lang}
                  t={t}
                  onLogSession={({ classId, sessionDate }) =>
                    setModal({ type: 'attendance', classId, sessionDate })
                  }
                  onOpenImport={(prefill) =>
                    setModal({
                      type: 'attendance_import',
                      classId: prefill?.classId,
                      sessionDate: prefill?.sessionDate,
                    })
                  }
                  onDownloadClassTemplate={handleDownloadClassTemplate}
                />
              ) : alertsSubTab === 'hw_alerts' ? (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">{t.tables.studentCode}</th>
                          <th className="py-3 px-4">{t.tables.studentName}</th>
                          <th className="py-3 px-4">{t.tables.classDivision}</th>
                          <th className="py-3 px-4">{t.tables.parentContact}</th>
                          <th className="py-3 px-4 text-right">{t.tables.consecutiveMissed}</th>
                          <th className="py-3 px-4">{t.tables.lastSession}</th>
                          <th className="py-3 px-4">{t.tables.severity}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredAlerts.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                              {t.alerts.noAlerts}
                            </td>
                          </tr>
                        ) : (
                          filteredAlerts.map((alert) => (
                            <tr key={alert.studentId} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4 font-mono-num text-xs text-slate-600">
                                {alert.studentCode}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-900">{alert.studentName}</td>
                              <td className="py-3 px-4 text-xs text-slate-700">
                                {alert.className} · {alert.branchCode}
                              </td>
                              <td className="py-3 px-4">
                                <div className="text-slate-800 text-xs">{alert.parentName || '—'}</div>
                                <div className="text-xs font-mono-num text-slate-500">{alert.parentPhone || '—'}</div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num font-bold text-red-600">
                                {alert.consecutiveMissed}
                              </td>
                              <td className="py-3 px-4 font-mono-num text-xs text-slate-600">
                                {alert.lastSessionDate}
                              </td>
                              <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                                <span className={alert.severity === 'critical' ? 'text-red-600' : 'text-amber-700'}>
                                  {alert.severity === 'critical' ? t.alerts.critical : t.alerts.warning}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : alertsSubTab === 'renewal_1on1' ? (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{t.alerts.renewal1on1Title}</h3>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">{t.tables.studentCode}</th>
                          <th className="py-3 px-4">{t.tables.studentName}</th>
                          <th className="py-3 px-4">{t.tables.classDivision}</th>
                          <th className="py-3 px-4">{t.tables.parentContact}</th>
                          <th className="py-3 px-4 text-right">{t.tables.sessionsLeft}</th>
                          <th className="py-3 px-4">{t.alerts.renewalStatusCol}</th>
                          <th className="py-3 px-4 text-right">{t.tables.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {kpis.renewal1on1Students.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                              {t.alerts.renewal1on1Empty}
                            </td>
                          </tr>
                        ) : (
                          kpis.renewal1on1Students.map((stu) => {
                            const cls = stu.classId ? classMap.get(stu.classId) : undefined;
                            const br = stu.branchId ? branchMap.get(stu.branchId) : undefined;
                            return (
                              <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                                  {stu.studentCode}
                                </td>
                                <td className="py-3 px-4 font-medium text-slate-900">{stu.fullName}</td>
                                <td className="py-3 px-4 text-xs text-slate-700">
                                  <div className="font-medium text-slate-800">{cls?.code ?? '—'}</div>
                                  <div className="text-slate-500">
                                    {cls ? t.divisions[cls.division] : '—'}
                                    {br ? ` · ${br.code}` : ''}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="text-slate-800 text-xs">{stu.parentName || '—'}</div>
                                  <div className="text-xs font-mono-num text-slate-500">{stu.parentPhone || '—'}</div>
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num font-bold whitespace-nowrap">
                                  <span className={stu.sessionsRemaining <= 2 ? 'text-red-600' : 'text-amber-700'}>
                                    {stu.sessionsRemaining}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-xs font-semibold text-brand-secondary whitespace-nowrap">
                                  {t.alerts.renewal1on1Badge}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyRenewalReminder(stu)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium btn-secondary-outline rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      {t.alerts.copyParentMsg}
                                    </button>
                                    {canManageAll && !hideFinance && (
                                      <button
                                        type="button"
                                        onClick={() => setModal({ type: 'tuition' })}
                                        className="px-2.5 py-1.5 text-xs font-medium btn-brand rounded-lg transition-colors cursor-pointer"
                                      >
                                        {t.actions.recordPayment}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">{t.tables.sessionDate}</th>
                          <th className="py-3 px-4">{t.tables.studentName}</th>
                          <th className="py-3 px-4">{t.tables.classDivision}</th>
                          <th className="py-3 px-4">{t.tables.attendance}</th>
                          <th className="py-3 px-4">{t.tables.hwSubmitted}</th>
                          <th className="py-3 px-4 text-right">{t.tables.scores}</th>
                          <th className="py-3 px-4">{t.tables.notes}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredAttendanceLog.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                              {t.empty.noRecords}
                            </td>
                          </tr>
                        ) : (
                          filteredAttendanceLog.map((rec) => {
                            const stu = studentMap.get(rec.studentId);
                            const cls = classMap.get(rec.classId);
                            return (
                              <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                                  {rec.sessionDate}
                                </td>
                                <td className="py-3 px-4 font-medium text-slate-900">
                                  {stu?.fullName ?? `#${rec.studentId}`}
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-700">{cls?.code ?? '—'}</td>
                                <td className="py-3 px-4 text-xs font-medium">
                                  <span
                                    className={
                                      rec.attendanceStatus === 'present'
                                        ? 'text-emerald-700'
                                        : rec.attendanceStatus === 'excused'
                                          ? 'text-amber-700'
                                          : 'text-red-600'
                                    }
                                  >
                                    {t.attendanceStatuses[rec.attendanceStatus]}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-xs font-medium">
                                  <span className={rec.hwSubmitted ? 'text-emerald-700' : 'text-red-600'}>
                                    {rec.hwSubmitted ? t.modals.hwYes : t.modals.hwNo}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-700 whitespace-nowrap">
                                  {rec.hwScore !== null ? rec.hwScore : '—'} / {rec.testScore !== null ? rec.testScore : '—'}
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                                  {rec.notes || '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 6: TIMESHEETS & PAYROLL (Inline Editable Bonus/Penalty + Auto Net Pay) */}
          {data && activeSection === 'payroll' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500 font-mono-num">
                  {visibleTimesheets.length} / {filteredTimesheets.length}
                </div>
                <div className="w-48">
                  <DatePickerInput
                    value={payrollDateFilter}
                    onChange={setPayrollDateFilter}
                    lang={lang}
                    compact
                    allowClear
                    placeholder={t.calendar.filterByDate}
                    todayLabel={t.actions.today}
                    clearLabel={t.actions.clearDate}
                    highlightedDates={timesheetDatesSet}
                  />
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">{t.tables.staffMember}</th>
                      <th className="py-3 px-4">{t.tables.classDivision}</th>
                      <th className="py-3 px-4">{t.tables.workDate}</th>
                      <th className="py-3 px-4 text-right">{t.tables.basePay}</th>
                      <th className="py-3 px-4 text-right">{t.tables.bonus} (₫)</th>
                      <th className="py-3 px-4 text-right">{t.tables.penalty} (₫)</th>
                      <th className="py-3 px-4 text-right">{t.tables.netPay}</th>
                      <th className="py-3 px-4 text-right">{t.tables.approval}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {visibleTimesheets.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                          {t.empty.noRecords}
                        </td>
                      </tr>
                    ) : (
                      visibleTimesheets.map((ts) => {
                        const staffMember = staffMap.get(ts.userId);
                        const cls = ts.classId ? classMap.get(ts.classId) : undefined;
                        const edited = timesheetEdits[ts.id];
                        const bonusVal = edited !== undefined ? edited.bonus : String(ts.bonus);
                        const penaltyVal = edited !== undefined ? edited.penalty : String(ts.penalty);
                        const netPay = Math.max(0, ts.basePay + Number(bonusVal || 0) - Number(penaltyVal || 0));
                        const isDirty = edited !== undefined && (Number(bonusVal) !== ts.bonus || Number(penaltyVal) !== ts.penalty);

                        return (
                          <tr key={ts.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{staffMember?.fullName ?? `#${ts.userId}`}</div>
                              <div className="text-xs text-slate-500">
                                {staffMember ? t.roles[staffMember.role] : '—'}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-xs font-medium text-slate-800">{cls?.code ?? '—'}</div>
                              <div className="text-xs text-slate-500 truncate max-w-[180px]">{ts.notes || '—'}</div>
                            </td>
                            <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                              {ts.workDate} · {ts.durationMinutes}{t.modals.minutes}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-700 whitespace-nowrap">
                              {formatVnd(ts.basePay, lang)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <input
                                type="number"
                                min={0}
                                step={10000}
                                disabled={!canApprovePayroll}
                                value={bonusVal}
                                onChange={(e) =>
                                  setTimesheetEdits((prev) => ({
                                    ...prev,
                                    [ts.id]: { bonus: e.target.value, penalty: penaltyVal },
                                  }))
                                }
                                className="w-24 px-2 py-1 text-right text-xs font-mono-num border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-500 focus-brand"
                              />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <input
                                type="number"
                                min={0}
                                step={10000}
                                disabled={!canApprovePayroll}
                                value={penaltyVal}
                                onChange={(e) =>
                                  setTimesheetEdits((prev) => ({
                                    ...prev,
                                    [ts.id]: { bonus: bonusVal, penalty: e.target.value },
                                  }))
                                }
                                className="w-24 px-2 py-1 text-right text-xs font-mono-num border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-500 focus-brand"
                              />
                            </td>
                            <td className="py-3 px-4 text-right font-mono-num font-semibold text-brand whitespace-nowrap">
                              {formatVnd(netPay, lang)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {isDirty && canApprovePayroll && (
                                  <button
                                    type="button"
                                    onClick={() => handleSaveTimesheetRow(ts)}
                                    className="px-2.5 py-1 text-xs font-medium btn-brand rounded-md transition-colors cursor-pointer"
                                  >
                                    {t.actions.save}
                                  </button>
                                )}
                                {ts.approved ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t.actions.approved}
                                  </span>
                                ) : canApprovePayroll ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSaveTimesheetRow(ts, true)}
                                    className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer"
                                  >
                                    {t.actions.approve}
                                  </button>
                                ) : (
                                  <span className="text-xs text-amber-700">{t.paymentStatuses.pending}</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              </div>
            </div>
          )}

          {/* SECTION 6B: TA DUTY ATTENDANCE, JOURNAL & HW GRADING */}
          {data && activeSection === 'ta_ops' && (
            <TaOperationsPanel
              logs={filteredTaDutyLogs}
              staff={data.staff}
              classes={data.classes}
              branches={data.branches}
              lang={lang}
              t={t}
              canEdit={canEditTaOps}
              onCreateLog={handleCreateTaDutyLog}
              onUpdateLog={handleUpdateTaDutyLog}
              onDeleteLog={handleDeleteTaDutyLog}
            />
          )}

          {/* SECTION 6C: TEST RESULTS & STUDENT RANKINGS */}
          {data && activeSection === 'test_rankings' && (
            <TestRankingsPanel
              attendance={filteredAttendance}
              students={filteredStudents}
              classes={filteredClasses}
              branches={data.branches}
              t={t}
              onOpenScoreImport={(prefill) =>
                setModal({ type: 'attendance_import', classId: prefill?.classId })
              }
              onExportSuccess={() => pushToast(t.toasts.rankingExported)}
            />
          )}

          {/* SECTION 7: ASSIGNMENTS & TEACHING MATERIALS */}
          {data && activeSection === 'assignments' && (
            <AssignmentsView
              assignments={filteredAssignments}
              classes={data.classes}
              staff={data.staff}
              canDelete={canManageAll}
              t={t}
              onOpenUpload={() => setModal({ type: 'upload' })}
              onDownload={handleDownloadAssignment}
              onDelete={handleDeleteAssignment}
            />
          )}
        </main>
      </div>
      </div>

      {/* Modals */}
      {data && modal.type === 'student' && (
        <StudentModal
          student={modal.student}
          classes={data.classes}
          branches={data.branches}
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleSaveStudent}
        />
      )}
      {data && modal.type === 'class' && (
        <ClassModal
          branches={data.branches}
          staff={data.staff}
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleCreateClass}
        />
      )}
      {data && modal.type === 'tuition' && (
        <TuitionModal
          students={
            isOnly1on1FinanceRole
              ? data.students.filter((s) => s.classId && classMap.get(s.classId)?.division === 'english_1on1')
              : data.students
          }
          classes={
            isOnly1on1FinanceRole
              ? data.classes.filter((c) => c.division === 'english_1on1')
              : data.classes
          }
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleCreateTuition}
        />
      )}
      {data && modal.type === 'attendance' && (
        <SessionRollCallModal
          students={data.students}
          classes={data.classes}
          existingAttendance={data.attendance}
          initialClassId={modal.classId}
          initialSessionDate={modal.sessionDate}
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleSubmitSessionRollCall}
        />
      )}
      {data && modal.type === 'attendance_import' && (
        <AttendanceImportModal
          students={data.students}
          classes={data.classes}
          existingAttendance={data.attendance}
          lang={lang}
          t={t}
          initialClassId={modal.classId}
          initialSessionDate={modal.sessionDate}
          onClose={() => setModal({ type: 'none' })}
          onTemplateDownloaded={() => pushToast(t.toasts.templateDownloaded)}
          onImportScores={handleImportScores}
        />
      )}
      {data && modal.type === 'timesheet' && (
        <TimesheetModal
          staff={data.staff}
          classes={
            isOnly1on1FinanceRole
              ? data.classes.filter((c) => c.division === 'english_1on1')
              : data.classes
          }
          students={
            isOnly1on1FinanceRole
              ? data.students.filter((s) => s.classId && classMap.get(s.classId)?.division === 'english_1on1')
              : data.students
          }
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleCreateTimesheet}
        />
      )}
      {data && modal.type === 'upload' && (
        <UploadAssignmentModal
          classes={data.classes}
          lang={lang}
          t={t}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleUploadAssignment}
        />
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-lg border text-xs font-medium shadow-md ${
              toast.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}
