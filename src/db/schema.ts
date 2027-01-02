import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const branches = pgTable('branches', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  nameEn: varchar('name_en', { length: 100 }).notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  role: varchar('role', { length: 30 }).notNull().default('manager'), // manager | branch_manager | assistant | teacher | ta
  branchId: integer('branch_id').references(() => branches.id),
  startDate: text('start_date'),
  baseSessionRate: integer('base_session_rate').notNull().default(250000),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classes = pgTable('classes', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 30 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  academicYear: varchar('academic_year', { length: 20 }).notNull(),
  division: varchar('division', { length: 30 }).notNull(), // math_science | english_online | english_offline | english_1on1
  branchId: integer('branch_id').references(() => branches.id),
  teacherId: integer('teacher_id').references(() => users.id),
  taId: integer('ta_id').references(() => users.id),
  scheduleInfo: text('schedule_info'),
  feePerSession: integer('fee_per_session').notNull().default(250000),
  openingDate: text('opening_date'),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  studentCode: varchar('student_code', { length: 30 }).notNull().unique(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  birthYear: integer('birth_year'),
  parentName: varchar('parent_name', { length: 120 }),
  parentFb: text('parent_fb'),
  parentPhone: varchar('parent_phone', { length: 30 }),
  parentEmail: varchar('parent_email', { length: 150 }),
  academicYear: varchar('academic_year', { length: 20 }).notNull().default('2025-2026'),
  classId: integer('class_id').references(() => classes.id, { onDelete: 'set null' }),
  branchId: integer('branch_id').references(() => branches.id),
  startDate: text('start_date'),
  status: varchar('status', { length: 20 }).notNull().default('active'), // active | pending_leave | left
  leaveDate: text('leave_date'),
  sessionsRemaining: integer('sessions_remaining').notNull().default(0),
  curriculumNotes: text('curriculum_notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const tuitionPayments = pgTable('tuition_payments', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  classId: integer('class_id').references(() => classes.id, { onDelete: 'set null' }),
  feePerSession: integer('fee_per_session').notNull(),
  sessionsCount: integer('sessions_count').notNull(),
  discountPercent: integer('discount_percent').notNull().default(0),
  totalAmount: integer('total_amount').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('paid'), // paid | pending | overdue
  periodStart: text('period_start'),
  paymentNotes: text('payment_notes'),
  paidAt: timestamp('paid_at').defaultNow(),
});

export const attendanceHomework = pgTable('attendance_homework', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  classId: integer('class_id')
    .notNull()
    .references(() => classes.id, { onDelete: 'cascade' }),
  sessionDate: text('session_date').notNull(),
  attendanceStatus: varchar('attendance_status', { length: 20 }).notNull(), // present | excused | unexcused
  hwSubmitted: boolean('hw_submitted').notNull().default(true),
  hwScore: real('hw_score'),
  testScore: real('test_score'),
  notes: text('notes'),
  recordedBy: integer('recorded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const timesheets = pgTable('timesheets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  classId: integer('class_id').references(() => classes.id, { onDelete: 'set null' }),
  studentId: integer('student_id').references(() => students.id, { onDelete: 'set null' }),
  workDate: text('work_date').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(90),
  basePay: integer('base_pay').notNull().default(0),
  bonus: integer('bonus').notNull().default(0),
  penalty: integer('penalty').notNull().default(0),
  approved: boolean('approved').notNull().default(false),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  classId: integer('class_id').references(() => classes.id, { onDelete: 'set null' }),
  uploadedBy: integer('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  title: varchar('title', { length: 200 }).notNull(),
  academicYear: varchar('academic_year', { length: 20 }).notNull().default('2025-2026'),
  subjectTag: varchar('subject_tag', { length: 80 }),
  gradeTag: varchar('grade_tag', { length: 40 }),
  weekUnit: varchar('week_unit', { length: 40 }),
  version: varchar('version', { length: 20 }).notNull().default('v1'),
  lessonDate: text('lesson_date'),
  originalFilename: varchar('original_filename', { length: 255 }).notNull(),
  storedFilename: varchar('stored_filename', { length: 255 }).notNull(),
  mimeType: varchar('mime_type', { length: 120 }),
  fileSizeBytes: integer('file_size_bytes').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const taDutyLogs = pgTable('ta_duty_logs', {
  id: serial('id').primaryKey(),
  taUserId: integer('ta_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  classId: integer('class_id').references(() => classes.id, { onDelete: 'set null' }),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  dutyDate: text('duty_date').notNull(),
  shiftLabel: varchar('shift_label', { length: 60 }).notNull().default('Ca tối'),
  dutyStatus: varchar('duty_status', { length: 20 }).notNull().default('present'), // present | late | absent
  journalStatus: varchar('journal_status', { length: 20 }).notNull().default('on_time'), // on_time | late | pending
  hwGradingStatus: varchar('hw_grading_status', { length: 20 }).notNull().default('on_time'), // on_time | late | pending
  notes: text('notes'),
  recordedBy: integer('recorded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const branchesRelations = relations(branches, ({ many }) => ({
  users: many(users),
  classes: many(classes),
  students: many(students),
  taDutyLogs: many(taDutyLogs),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  branch: one(branches, {
    fields: [users.branchId],
    references: [branches.id],
  }),
  timesheets: many(timesheets),
  assignments: many(assignments),
  taDutyLogs: many(taDutyLogs),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  branch: one(branches, {
    fields: [classes.branchId],
    references: [branches.id],
  }),
  teacher: one(users, {
    fields: [classes.teacherId],
    references: [users.id],
  }),
  ta: one(users, {
    fields: [classes.taId],
    references: [users.id],
  }),
  students: many(students),
  tuitionPayments: many(tuitionPayments),
  attendanceRecords: many(attendanceHomework),
  assignments: many(assignments),
  taDutyLogs: many(taDutyLogs),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  class: one(classes, {
    fields: [students.classId],
    references: [classes.id],
  }),
  branch: one(branches, {
    fields: [students.branchId],
    references: [branches.id],
  }),
  tuitionPayments: many(tuitionPayments),
  attendanceRecords: many(attendanceHomework),
}));
