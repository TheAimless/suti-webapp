export type Role = 'manager' | 'branch_manager' | 'assistant' | 'teacher' | 'ta';
export type Division = 'math_science' | 'english_online' | 'english_offline' | 'english_1on1';
export type StudentStatus = 'active' | 'pending_leave' | 'left';
export type PaymentStatus = 'paid' | 'pending' | 'overdue';
export type AttendanceStatus = 'present' | 'excused' | 'unexcused';
export type DutyAttendanceStatus = 'present' | 'late' | 'absent';
export type TimelinessStatus = 'on_time' | 'late' | 'pending';
export type Language = 'vi' | 'en';
export type AppTheme = 'suti' | 'classic';

export interface Branch {
  id: number;
  code: string;
  name: string;
  nameEn: string;
}

export interface StaffUser {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  role: Role;
  branchId: number | null;
  startDate: string | null;
  baseSessionRate: number;
}

export interface ClassItem {
  id: number;
  code: string;
  name: string;
  academicYear: string;
  division: Division;
  branchId: number | null;
  teacherId: number | null;
  taId: number | null;
  scheduleInfo: string | null;
  feePerSession: number;
  openingDate: string | null;
  status: string;
}

export interface Student {
  id: number;
  studentCode: string;
  fullName: string;
  birthYear: number | null;
  parentName: string | null;
  parentFb: string | null;
  parentPhone: string | null;
  parentEmail: string | null;
  academicYear: string;
  classId: number | null;
  branchId: number | null;
  startDate: string | null;
  status: StudentStatus;
  leaveDate: string | null;
  sessionsRemaining: number;
  curriculumNotes: string | null;
}

export interface TuitionPayment {
  id: number;
  studentId: number;
  classId: number | null;
  feePerSession: number;
  sessionsCount: number;
  discountPercent: number;
  totalAmount: number;
  status: PaymentStatus;
  periodStart: string | null;
  paymentNotes: string | null;
  paidAt: string;
}

export interface AttendanceRecord {
  id: number;
  studentId: number;
  classId: number;
  sessionDate: string;
  attendanceStatus: AttendanceStatus;
  hwSubmitted: boolean;
  hwScore: number | null;
  testScore: number | null;
  notes: string | null;
  recordedBy: number | null;
}

export interface TimesheetItem {
  id: number;
  userId: number;
  classId: number | null;
  studentId: number | null;
  workDate: string;
  durationMinutes: number;
  basePay: number;
  bonus: number;
  penalty: number;
  approved: boolean;
  notes: string | null;
}

export interface AssignmentItem {
  id: number;
  classId: number | null;
  uploadedBy: number | null;
  title: string;
  academicYear: string;
  subjectTag: string | null;
  gradeTag: string | null;
  weekUnit: string | null;
  version: string;
  lessonDate: string | null;
  originalFilename: string;
  storedFilename: string;
  mimeType: string | null;
  fileSizeBytes: number;
  createdAt: string;
}

export interface HomeworkAlert {
  studentId: number;
  studentCode: string;
  studentName: string;
  parentName: string | null;
  parentPhone: string | null;
  classId: number | null;
  className: string;
  division: Division | null;
  branchId: number | null;
  branchCode: string;
  consecutiveMissed: number;
  lastSessionDate: string;
  severity: 'critical' | 'warning';
}

export interface TaDutyLog {
  id: number;
  taUserId: number;
  classId: number | null;
  branchId: number | null;
  dutyDate: string;
  shiftLabel: string;
  dutyStatus: DutyAttendanceStatus;
  journalStatus: TimelinessStatus;
  hwGradingStatus: TimelinessStatus;
  notes: string | null;
  recordedBy: number | null;
}

export interface BootstrapPayload {
  currentUser: StaffUser;
  branches: Branch[];
  staff: StaffUser[];
  classes: ClassItem[];
  students: Student[];
  tuitionPayments: TuitionPayment[];
  attendance: AttendanceRecord[];
  timesheets: TimesheetItem[];
  assignments: AssignmentItem[];
  homeworkAlerts: HomeworkAlert[];
  taDutyLogs: TaDutyLog[];
}
