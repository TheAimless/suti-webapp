import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  checkDatabaseHealth,
  createAssignment,
  createAttendanceRecord,
  createAttendanceRecordsBulk,
  createClass,
  createStudent,
  createTaDutyLog,
  createTimesheet,
  createTuitionPayment,
  deleteAssignment,
  deleteStudent,
  deleteTaDutyLog,
  getAssignmentById,
  getBootstrapData,
  getOrCreateUser,
  importScoresBulk,
  updateStudent,
  updateTaDutyLog,
  updateTimesheet,
  updateTuitionPaymentStatus,
  upsertSessionAttendance,
} from './src/db/repository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const uploadDir = path.resolve(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const allowedExt = new Set([
  '.docx',
  '.doc',
  '.pdf',
  '.xlsx',
  '.xls',
  '.png',
  '.jpg',
  '.jpeg',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExt.has(ext)) {
      cb(null, true);
      return;
    }
    cb(new Error(`Unsupported file format: ${ext}. Allowed: .docx, .pdf, .xlsx, .png, .jpg`));
  },
});

const VALID_DIVISIONS = new Set(['math_science', 'english_online', 'english_offline', 'english_1on1']);
const VALID_STUDENT_STATUS = new Set(['active', 'pending_leave', 'left']);
const VALID_PAYMENT_STATUS = new Set(['paid', 'pending', 'overdue']);
const VALID_ATTENDANCE_STATUS = new Set(['present', 'excused', 'unexcused']);
const VALID_DUTY_STATUS = new Set(['present', 'late', 'absent']);
const VALID_TIMELINESS_STATUS = new Set(['on_time', 'late', 'pending']);

function parsePositiveInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function isValidIsoDate(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  return dt.getFullYear() === year && dt.getMonth() === month && dt.getDate() === day;
}

function parseOptionalScore(val: unknown): { ok: boolean; value: number | null } {
  if (val === '' || val === null || val === undefined) return { ok: true, value: null };
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 10) return { ok: false, value: null };
  return { ok: true, value: Math.round(num * 10) / 10 };
}

function getSafeUploadPath(storedFilename: string): string | null {
  const baseName = path.basename(storedFilename);
  const resolved = path.resolve(uploadDir, baseName);
  if (!resolved.startsWith(uploadDir + path.sep)) {
    return null;
  }
  return resolved;
}

async function resolveCurrentUser(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? `${uid}@suti.edu.vn`;
  const displayName = typeof req.user!.name === 'string' ? req.user!.name : undefined;
  return getOrCreateUser(uid, email, displayName);
}

function readGuestConfig(): { enableGuestMode: boolean; autoLoginGuest: boolean } {
  let fileCfg: { enableGuestMode?: unknown; autoLoginGuest?: unknown } = {};
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'suti.config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      fileCfg = parsed;
    }
  } catch {
    // Default to guest mode disabled if suti.config.json is absent or unreadable
  }

  const enableGuestMode =
    process.env.ENABLE_GUEST_MODE === 'true' || fileCfg.enableGuestMode === true;
  const autoLoginGuest =
    enableGuestMode &&
    (process.env.AUTO_LOGIN_GUEST === 'true' || fileCfg.autoLoginGuest === true);

  return { enableGuestMode, autoLoginGuest };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Public runtime feature config (never exposes secrets)
  app.get('/api/config', (_req, res) => {
    res.json(readGuestConfig());
  });

  // Health check endpoint (lazy DB check only when requested; never on startup)
  app.get('/api/health', async (_req, res) => {
    const healthy = await checkDatabaseHealth();
    if (healthy) {
      res.json({ status: 'ok', database: 'connected' });
    } else {
      res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  // Protected bootstrap payload
  app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const payload = await getBootstrapData(currentUser);
      res.json(payload);
    } catch (error) {
      console.error('GET /api/bootstrap failed:', error);
      res.status(500).json({ error: 'Unable to load workspace data.' });
    }
  });

  // Students CRUD
  app.post('/api/students', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const {
        studentCode,
        fullName,
        birthYear,
        parentName,
        parentFb,
        parentPhone,
        parentEmail,
        academicYear,
        classId,
        branchId,
        startDate,
        status,
        sessionsRemaining,
        curriculumNotes,
      } = req.body ?? {};

      if (typeof studentCode !== 'string' || !studentCode.trim() || typeof fullName !== 'string' || !fullName.trim()) {
        res.status(400).json({ error: 'Student code and full name are required.' });
        return;
      }

      const safeStatus = typeof status === 'string' && VALID_STUDENT_STATUS.has(status) ? status : 'active';
      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : parsePositiveInt(branchId);

      const created = await createStudent({
        studentCode,
        fullName,
        birthYear: birthYear ? Number(birthYear) : null,
        parentName,
        parentFb,
        parentPhone,
        parentEmail,
        academicYear,
        classId: parsePositiveInt(classId),
        branchId: scopedBranchId,
        startDate,
        status: safeStatus,
        sessionsRemaining: Number(sessionsRemaining || 0),
        curriculumNotes,
      });

      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/students failed:', error);
      res.status(500).json({ error: 'Unable to create student record.' });
    }
  });

  app.patch('/api/students/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }

      const body = req.body ?? {};
      const patch: Record<string, unknown> = {};
      if (typeof body.fullName === 'string' && body.fullName.trim()) patch.fullName = body.fullName.trim();
      if (body.birthYear !== undefined) patch.birthYear = body.birthYear ? Number(body.birthYear) : null;
      if (body.parentName !== undefined) patch.parentName = body.parentName ? String(body.parentName).trim() : null;
      if (body.parentFb !== undefined) patch.parentFb = body.parentFb ? String(body.parentFb).trim() : null;
      if (body.parentPhone !== undefined) patch.parentPhone = body.parentPhone ? String(body.parentPhone).trim() : null;
      if (body.parentEmail !== undefined) patch.parentEmail = body.parentEmail ? String(body.parentEmail).trim() : null;
      if (typeof body.academicYear === 'string' && body.academicYear.trim()) patch.academicYear = body.academicYear.trim();
      if (body.classId !== undefined) patch.classId = parsePositiveInt(body.classId);
      if (body.branchId !== undefined) patch.branchId = parsePositiveInt(body.branchId);
      if (typeof body.status === 'string' && VALID_STUDENT_STATUS.has(body.status)) patch.status = body.status;
      if (body.leaveDate !== undefined) patch.leaveDate = body.leaveDate ? String(body.leaveDate) : null;
      if (body.sessionsRemaining !== undefined) patch.sessionsRemaining = Math.max(0, Math.round(Number(body.sessionsRemaining)));
      if (body.curriculumNotes !== undefined) patch.curriculumNotes = body.curriculumNotes ? String(body.curriculumNotes).trim() : null;

      const updated = await updateStudent(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('PATCH /api/students/:id failed:', error);
      res.status(500).json({ error: 'Unable to update student record.' });
    }
  });

  app.delete('/api/students/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      if (currentUser.role !== 'manager' && currentUser.role !== 'branch_manager') {
        res.status(403).json({ error: 'Forbidden: Manager role required.' });
        return;
      }
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid student ID.' });
        return;
      }
      const deleted = await deleteStudent(id);
      if (!deleted) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      res.json({ deletedId: id });
    } catch (error) {
      console.error('DELETE /api/students/:id failed:', error);
      res.status(500).json({ error: 'Unable to delete student.' });
    }
  });

  // Classes CRUD
  app.post('/api/classes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const { code, name, academicYear, division, branchId, teacherId, taId, scheduleInfo, feePerSession, openingDate } = req.body ?? {};
      if (typeof code !== 'string' || !code.trim() || typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ error: 'Class code and name are required.' });
        return;
      }
      if (typeof division !== 'string' || !VALID_DIVISIONS.has(division)) {
        res.status(400).json({ error: 'Invalid class division.' });
        return;
      }

      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : parsePositiveInt(branchId);

      const created = await createClass({
        code,
        name,
        academicYear: typeof academicYear === 'string' && academicYear.trim() ? academicYear : '2025-2026',
        division,
        branchId: scopedBranchId,
        teacherId: parsePositiveInt(teacherId),
        taId: parsePositiveInt(taId),
        scheduleInfo,
        feePerSession: Number(feePerSession || 250000),
        openingDate,
      });

      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/classes failed:', error);
      res.status(500).json({ error: 'Unable to create class.' });
    }
  });

  // Tuition Payments
  app.post('/api/tuition', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const { studentId, classId, feePerSession, sessionsCount, discountPercent, status, periodStart, paymentNotes } = req.body ?? {};
      const validStudentId = parsePositiveInt(studentId);
      if (!validStudentId || Number(feePerSession) <= 0 || Number(sessionsCount) <= 0) {
        res.status(400).json({ error: 'Valid student, session fee, and session count are required.' });
        return;
      }
      const safeStatus = typeof status === 'string' && VALID_PAYMENT_STATUS.has(status) ? status : 'paid';

      const created = await createTuitionPayment({
        studentId: validStudentId,
        classId: parsePositiveInt(classId),
        feePerSession: Number(feePerSession),
        sessionsCount: Number(sessionsCount),
        discountPercent: Number(discountPercent || 0),
        status: safeStatus,
        periodStart,
        paymentNotes,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/tuition failed:', error);
      res.status(500).json({ error: 'Unable to record tuition payment.' });
    }
  });

  app.patch('/api/tuition/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      const { status } = req.body ?? {};
      if (!id || typeof status !== 'string' || !VALID_PAYMENT_STATUS.has(status)) {
        res.status(400).json({ error: 'Valid payment ID and status are required.' });
        return;
      }
      const updated = await updateTuitionPaymentStatus(id, status);
      if (!updated) {
        res.status(404).json({ error: 'Payment record not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('PATCH /api/tuition/:id failed:', error);
      res.status(500).json({ error: 'Unable to update payment status.' });
    }
  });

  // Attendance & Homework
  app.post('/api/attendance', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const { studentId, classId, sessionDate, attendanceStatus, hwSubmitted, hwScore, testScore, notes } = req.body ?? {};
      const validStudentId = parsePositiveInt(studentId);
      const validClassId = parsePositiveInt(classId);
      if (!validStudentId || !validClassId || typeof sessionDate !== 'string' || !sessionDate.trim()) {
        res.status(400).json({ error: 'Student, class, and session date are required.' });
        return;
      }
      if (typeof attendanceStatus !== 'string' || !VALID_ATTENDANCE_STATUS.has(attendanceStatus)) {
        res.status(400).json({ error: 'Invalid attendance status.' });
        return;
      }

      const created = await createAttendanceRecord({
        studentId: validStudentId,
        classId: validClassId,
        sessionDate: sessionDate.trim(),
        attendanceStatus,
        hwSubmitted: Boolean(hwSubmitted),
        hwScore: hwScore !== '' && hwScore !== null && hwScore !== undefined ? Number(hwScore) : null,
        testScore: testScore !== '' && testScore !== null && testScore !== undefined ? Number(testScore) : null,
        notes,
        recordedBy: currentUser.id,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/attendance failed:', error);
      res.status(500).json({ error: 'Unable to save attendance & homework record.' });
    }
  });

  app.post('/api/attendance/import', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const { records } = req.body ?? {};
      if (!Array.isArray(records) || records.length === 0) {
        res.status(400).json({ error: 'At least one attendance record is required for import.' });
        return;
      }
      if (records.length > 500) {
        res.status(400).json({ error: 'Import batch exceeds maximum limit of 500 rows.' });
        return;
      }

      const validated: Array<{
        studentId: number;
        classId: number;
        sessionDate: string;
        attendanceStatus: string;
        hwSubmitted: boolean;
        hwScore: number | null;
        testScore: number | null;
        notes: string | null;
      }> = [];

      for (let i = 0; i < records.length; i++) {
        const row = records[i] ?? {};
        const validStudentId = parsePositiveInt(row.studentId);
        const validClassId = parsePositiveInt(row.classId);
        if (!validStudentId || !validClassId) {
          res.status(400).json({ error: `Row ${i + 1}: Valid student and class are required.` });
          return;
        }
        if (!isValidIsoDate(row.sessionDate)) {
          res.status(400).json({ error: `Row ${i + 1}: Invalid session date (expected YYYY-MM-DD).` });
          return;
        }
        if (typeof row.attendanceStatus !== 'string' || !VALID_ATTENDANCE_STATUS.has(row.attendanceStatus)) {
          res.status(400).json({ error: `Row ${i + 1}: Invalid attendance status.` });
          return;
        }
        const hwScoreParsed = parseOptionalScore(row.hwScore);
        const testScoreParsed = parseOptionalScore(row.testScore);
        if (!hwScoreParsed.ok || !testScoreParsed.ok) {
          res.status(400).json({ error: `Row ${i + 1}: Scores must be numbers between 0 and 10.` });
          return;
        }
        const notes =
          typeof row.notes === 'string' && row.notes.trim()
            ? row.notes.trim().slice(0, 500)
            : null;

        validated.push({
          studentId: validStudentId,
          classId: validClassId,
          sessionDate: row.sessionDate.trim(),
          attendanceStatus: row.attendanceStatus,
          hwSubmitted: Boolean(row.hwSubmitted),
          hwScore: Boolean(row.hwSubmitted) ? hwScoreParsed.value : 0,
          testScore: testScoreParsed.value,
          notes,
        });
      }

      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : null;

      const created = await createAttendanceRecordsBulk(validated, currentUser.id, scopedBranchId);
      res.status(201).json({ importedCount: created.length, records: created });
    } catch (error) {
      const statusCode =
        error instanceof Error && 'statusCode' in error
          ? Number((error as Error & { statusCode?: number }).statusCode)
          : 500;
      if (statusCode === 400 || statusCode === 403) {
        res.status(statusCode).json({ error: error instanceof Error ? error.message : 'Invalid import data.' });
        return;
      }
      console.error('POST /api/attendance/import failed:', error);
      res.status(500).json({ error: 'Unable to import attendance records.' });
    }
  });

  // Class Session Roll Call (auto-checked attendance upsert, separate from score submission)
  app.post('/api/attendance/session', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const { classId, sessionDate, entries } = req.body ?? {};
      const validClassId = parsePositiveInt(classId);
      if (!validClassId || !isValidIsoDate(sessionDate)) {
        res.status(400).json({ error: 'Valid class and session date (YYYY-MM-DD) are required.' });
        return;
      }
      if (!Array.isArray(entries) || entries.length === 0) {
        res.status(400).json({ error: 'At least one student attendance entry is required.' });
        return;
      }
      if (entries.length > 200) {
        res.status(400).json({ error: 'Session roll call exceeds maximum limit of 200 students.' });
        return;
      }

      const validatedEntries: Array<{
        studentId: number;
        attendanceStatus: string;
        hwSubmitted: boolean;
        notes: string | null;
      }> = [];

      for (let i = 0; i < entries.length; i++) {
        const row = entries[i] ?? {};
        const validStudentId = parsePositiveInt(row.studentId);
        if (!validStudentId) {
          res.status(400).json({ error: `Entry ${i + 1}: Valid student ID is required.` });
          return;
        }
        if (typeof row.attendanceStatus !== 'string' || !VALID_ATTENDANCE_STATUS.has(row.attendanceStatus)) {
          res.status(400).json({ error: `Entry ${i + 1}: Invalid attendance status.` });
          return;
        }
        const notes =
          typeof row.notes === 'string' && row.notes.trim()
            ? row.notes.trim().slice(0, 500)
            : null;
        validatedEntries.push({
          studentId: validStudentId,
          attendanceStatus: row.attendanceStatus,
          hwSubmitted: Boolean(row.hwSubmitted),
          notes,
        });
      }

      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : null;

      const saved = await upsertSessionAttendance(
        {
          classId: validClassId,
          sessionDate: sessionDate.trim(),
          entries: validatedEntries,
        },
        currentUser.id,
        scopedBranchId,
      );
      res.status(201).json({ savedCount: saved.length, records: saved });
    } catch (error) {
      const statusCode =
        error instanceof Error && 'statusCode' in error
          ? Number((error as Error & { statusCode?: number }).statusCode)
          : 500;
      if (statusCode === 400 || statusCode === 403) {
        res.status(statusCode).json({ error: error instanceof Error ? error.message : 'Invalid session attendance data.' });
        return;
      }
      console.error('POST /api/attendance/session failed:', error);
      res.status(500).json({ error: 'Unable to save class attendance.' });
    }
  });

  // Dedicated Score Submission Import (HW & Test scores via Excel/CSV)
  app.post('/api/scores/import', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const { records } = req.body ?? {};
      if (!Array.isArray(records) || records.length === 0) {
        res.status(400).json({ error: 'At least one score row is required for import.' });
        return;
      }
      if (records.length > 500) {
        res.status(400).json({ error: 'Score import batch exceeds maximum limit of 500 rows.' });
        return;
      }

      const validated: Array<{
        studentId: number;
        classId: number;
        sessionDate: string;
        hwScore: number | null;
        testScore: number | null;
        notes: string | null;
      }> = [];

      for (let i = 0; i < records.length; i++) {
        const row = records[i] ?? {};
        const validStudentId = parsePositiveInt(row.studentId);
        const validClassId = parsePositiveInt(row.classId);
        if (!validStudentId || !validClassId) {
          res.status(400).json({ error: `Row ${i + 1}: Valid student and class are required.` });
          return;
        }
        if (!isValidIsoDate(row.sessionDate)) {
          res.status(400).json({ error: `Row ${i + 1}: Invalid session date (expected YYYY-MM-DD).` });
          return;
        }
        const hwScoreParsed = parseOptionalScore(row.hwScore);
        const testScoreParsed = parseOptionalScore(row.testScore);
        if (!hwScoreParsed.ok || !testScoreParsed.ok) {
          res.status(400).json({ error: `Row ${i + 1}: Scores must be numbers between 0 and 10.` });
          return;
        }
        if (hwScoreParsed.value === null && testScoreParsed.value === null) {
          res.status(400).json({ error: `Row ${i + 1}: Provide at least a HW score or a test score.` });
          return;
        }
        const notes =
          typeof row.notes === 'string' && row.notes.trim()
            ? row.notes.trim().slice(0, 500)
            : null;

        validated.push({
          studentId: validStudentId,
          classId: validClassId,
          sessionDate: row.sessionDate.trim(),
          hwScore: hwScoreParsed.value,
          testScore: testScoreParsed.value,
          notes,
        });
      }

      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : null;

      const summary = await importScoresBulk(validated, currentUser.id, scopedBranchId);
      res.status(201).json(summary);
    } catch (error) {
      const statusCode =
        error instanceof Error && 'statusCode' in error
          ? Number((error as Error & { statusCode?: number }).statusCode)
          : 500;
      if (statusCode === 400 || statusCode === 403) {
        res.status(statusCode).json({ error: error instanceof Error ? error.message : 'Invalid score import data.' });
        return;
      }
      console.error('POST /api/scores/import failed:', error);
      res.status(500).json({ error: 'Unable to import scores.' });
    }
  });

  // Timesheets & Payroll
  app.post('/api/timesheets', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const { userId, classId, studentId, workDate, durationMinutes, basePay, bonus, penalty, notes } = req.body ?? {};
      const validUserId = parsePositiveInt(userId);
      if (!validUserId || typeof workDate !== 'string' || !workDate.trim()) {
        res.status(400).json({ error: 'Staff member and work date are required.' });
        return;
      }

      const created = await createTimesheet({
        userId: validUserId,
        classId: parsePositiveInt(classId),
        studentId: parsePositiveInt(studentId),
        workDate: workDate.trim(),
        durationMinutes: Number(durationMinutes || 90),
        basePay: Number(basePay || 0),
        bonus: Number(bonus || 0),
        penalty: Number(penalty || 0),
        notes,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/timesheets failed:', error);
      res.status(500).json({ error: 'Unable to create timesheet entry.' });
    }
  });

  app.patch('/api/timesheets/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid timesheet ID.' });
        return;
      }

      const { bonus, penalty, basePay, approved, notes } = req.body ?? {};
      const updated = await updateTimesheet(id, {
        bonus: bonus !== undefined ? Number(bonus) : undefined,
        penalty: penalty !== undefined ? Number(penalty) : undefined,
        basePay: basePay !== undefined ? Number(basePay) : undefined,
        approved: approved !== undefined ? Boolean(approved) : undefined,
        notes: notes !== undefined ? String(notes) : undefined,
      });

      if (!updated) {
        res.status(404).json({ error: 'Timesheet entry not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('PATCH /api/timesheets/:id failed:', error);
      res.status(500).json({ error: 'Unable to update timesheet entry.' });
    }
  });

  // TA Duty Attendance, Journal Timeliness & HW Grading Timeliness
  app.post('/api/ta-duty-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const currentUser = await resolveCurrentUser(req);
      const {
        taUserId,
        classId,
        branchId,
        dutyDate,
        shiftLabel,
        dutyStatus,
        journalStatus,
        hwGradingStatus,
        notes,
      } = req.body ?? {};

      const validTaId = parsePositiveInt(taUserId);
      if (!validTaId || !isValidIsoDate(dutyDate)) {
        res.status(400).json({ error: 'Valid TA staff member and duty date (YYYY-MM-DD) are required.' });
        return;
      }
      const safeDuty = typeof dutyStatus === 'string' && VALID_DUTY_STATUS.has(dutyStatus) ? dutyStatus : 'present';
      const safeJournal =
        typeof journalStatus === 'string' && VALID_TIMELINESS_STATUS.has(journalStatus)
          ? journalStatus
          : 'on_time';
      const safeHwGrading =
        typeof hwGradingStatus === 'string' && VALID_TIMELINESS_STATUS.has(hwGradingStatus)
          ? hwGradingStatus
          : 'on_time';

      const scopedBranchId =
        currentUser.role === 'branch_manager' && currentUser.branchId
          ? currentUser.branchId
          : parsePositiveInt(branchId);

      const created = await createTaDutyLog({
        taUserId: validTaId,
        classId: parsePositiveInt(classId),
        branchId: scopedBranchId,
        dutyDate: dutyDate.trim(),
        shiftLabel: typeof shiftLabel === 'string' && shiftLabel.trim() ? shiftLabel.trim().slice(0, 60) : 'Ca tối',
        dutyStatus: safeDuty,
        journalStatus: safeJournal,
        hwGradingStatus: safeHwGrading,
        notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : null,
        recordedBy: currentUser.id,
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('POST /api/ta-duty-logs failed:', error);
      res.status(500).json({ error: 'Unable to save TA duty log.' });
    }
  });

  app.patch('/api/ta-duty-logs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid TA duty log ID.' });
        return;
      }
      const { dutyStatus, journalStatus, hwGradingStatus, shiftLabel, notes } = req.body ?? {};
      const patch: {
        dutyStatus?: string;
        journalStatus?: string;
        hwGradingStatus?: string;
        shiftLabel?: string;
        notes?: string | null;
      } = {};

      if (dutyStatus !== undefined) {
        if (typeof dutyStatus !== 'string' || !VALID_DUTY_STATUS.has(dutyStatus)) {
          res.status(400).json({ error: 'Invalid duty attendance status.' });
          return;
        }
        patch.dutyStatus = dutyStatus;
      }
      if (journalStatus !== undefined) {
        if (typeof journalStatus !== 'string' || !VALID_TIMELINESS_STATUS.has(journalStatus)) {
          res.status(400).json({ error: 'Invalid journal timeliness status.' });
          return;
        }
        patch.journalStatus = journalStatus;
      }
      if (hwGradingStatus !== undefined) {
        if (typeof hwGradingStatus !== 'string' || !VALID_TIMELINESS_STATUS.has(hwGradingStatus)) {
          res.status(400).json({ error: 'Invalid homework grading timeliness status.' });
          return;
        }
        patch.hwGradingStatus = hwGradingStatus;
      }
      if (typeof shiftLabel === 'string' && shiftLabel.trim()) {
        patch.shiftLabel = shiftLabel.trim().slice(0, 60);
      }
      if (notes !== undefined) {
        patch.notes = typeof notes === 'string' ? notes.trim().slice(0, 500) : null;
      }

      const updated = await updateTaDutyLog(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'TA duty log not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('PATCH /api/ta-duty-logs/:id failed:', error);
      res.status(500).json({ error: 'Unable to update TA duty log.' });
    }
  });

  app.delete('/api/ta-duty-logs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid TA duty log ID.' });
        return;
      }
      const deleted = await deleteTaDutyLog(id);
      if (!deleted) {
        res.status(404).json({ error: 'TA duty log not found.' });
        return;
      }
      res.json({ deletedId: id });
    } catch (error) {
      console.error('DELETE /api/ta-duty-logs/:id failed:', error);
      res.status(500).json({ error: 'Unable to delete TA duty log.' });
    }
  });

  // Assignments & Teaching Materials File Uploads
  app.post('/api/assignments', requireAuth, (req: AuthRequest, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        res.status(400).json({ error: uploadErr.message || 'File upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select a file to upload.' });
        return;
      }

      try {
        const currentUser = await resolveCurrentUser(req);
        const { classId, title, academicYear, subjectTag, gradeTag, weekUnit, version, lessonDate } = req.body ?? {};

        const created = await createAssignment({
          classId: parsePositiveInt(classId),
          uploadedBy: currentUser.id,
          title: typeof title === 'string' && title.trim() ? title : req.file.originalname,
          academicYear: typeof academicYear === 'string' && academicYear.trim() ? academicYear : '2025-2026',
          subjectTag: typeof subjectTag === 'string' ? subjectTag : null,
          gradeTag: typeof gradeTag === 'string' ? gradeTag : null,
          weekUnit: typeof weekUnit === 'string' ? weekUnit : null,
          version: typeof version === 'string' && version.trim() ? version : 'v1',
          lessonDate: typeof lessonDate === 'string' && lessonDate.trim() ? lessonDate : null,
          originalFilename: req.file.originalname,
          storedFilename: req.file.filename,
          mimeType: req.file.mimetype,
          fileSizeBytes: req.file.size,
        });

        res.status(201).json(created);
      } catch (error) {
        console.error('POST /api/assignments failed:', error);
        const safePath = getSafeUploadPath(req.file.filename);
        if (safePath && fs.existsSync(safePath)) {
          fs.unlinkSync(safePath);
        }
        res.status(500).json({ error: 'Unable to save assignment metadata.' });
      }
    });
  });

  app.get('/api/assignments/:id/download', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid assignment ID.' });
        return;
      }

      const record = await getAssignmentById(id);
      if (!record) {
        res.status(404).json({ error: 'Assignment not found.' });
        return;
      }

      const safePath = getSafeUploadPath(record.storedFilename);
      if (!safePath || !fs.existsSync(safePath)) {
        res.status(404).json({ error: 'File no longer exists on storage.' });
        return;
      }

      res.download(safePath, path.basename(record.originalFilename));
    } catch (error) {
      console.error('GET /api/assignments/:id/download failed:', error);
      res.status(500).json({ error: 'Unable to download assignment.' });
    }
  });

  app.delete('/api/assignments/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await resolveCurrentUser(req);
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid assignment ID.' });
        return;
      }

      const deleted = await deleteAssignment(id);
      if (!deleted) {
        res.status(404).json({ error: 'Assignment not found.' });
        return;
      }

      const safePath = getSafeUploadPath(deleted.storedFilename);
      if (safePath && fs.existsSync(safePath)) {
        fs.unlinkSync(safePath);
      }

      res.json({ deletedId: id });
    } catch (error) {
      console.error('DELETE /api/assignments/:id failed:', error);
      res.status(500).json({ error: 'Unable to delete assignment.' });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SuTi Education server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
