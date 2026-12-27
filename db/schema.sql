-- SuTi Education Internal Management System — PostgreSQL Schema
-- Mirrors src/db/schema.ts for local Docker PostgreSQL initialization

CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL
);

INSERT INTO branches (code, name, name_en) VALUES
  ('HQ', 'Hội sở (Headquarters)', 'Headquarters (HQ)'),
  ('TX', 'CN Thanh Xuân', 'Thanh Xuan Branch'),
  ('CG', 'CN Cầu Giấy', 'Cau Giay Branch'),
  ('HD', 'CN Hà Đông', 'Ha Dong Branch'),
  ('BTL', 'CN Bắc Từ Liêm', 'Bac Tu Liem Branch')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'manager' CHECK (role IN ('manager', 'branch_manager', 'assistant', 'teacher', 'ta')),
  branch_id INT REFERENCES branches(id),
  start_date TEXT,
  base_session_rate INT NOT NULL DEFAULT 250000,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  division VARCHAR(30) NOT NULL CHECK (division IN ('math_science', 'english_online', 'english_offline', 'english_1on1')),
  branch_id INT REFERENCES branches(id),
  teacher_id INT REFERENCES users(id),
  ta_id INT REFERENCES users(id),
  schedule_info TEXT,
  fee_per_session INT NOT NULL DEFAULT 250000,
  opening_date TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  student_code VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  birth_year INT,
  parent_name VARCHAR(120),
  parent_fb TEXT,
  parent_phone VARCHAR(30),
  parent_email VARCHAR(150),
  academic_year VARCHAR(20) NOT NULL DEFAULT '2025-2026',
  class_id INT REFERENCES classes(id) ON DELETE SET NULL,
  branch_id INT REFERENCES branches(id),
  start_date TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_leave', 'left')),
  leave_date TEXT,
  sessions_remaining INT NOT NULL DEFAULT 0,
  curriculum_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tuition_payments (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id INT REFERENCES classes(id) ON DELETE SET NULL,
  fee_per_session INT NOT NULL,
  sessions_count INT NOT NULL,
  discount_percent INT NOT NULL DEFAULT 0,
  total_amount INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'overdue')),
  period_start TEXT,
  payment_notes TEXT,
  paid_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_homework (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  session_date TEXT NOT NULL,
  attendance_status VARCHAR(20) NOT NULL CHECK (attendance_status IN ('present', 'excused', 'unexcused')),
  hw_submitted BOOLEAN NOT NULL DEFAULT TRUE,
  hw_score REAL,
  test_score REAL,
  notes TEXT,
  recorded_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheets (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INT REFERENCES classes(id) ON DELETE SET NULL,
  student_id INT REFERENCES students(id) ON DELETE SET NULL,
  work_date TEXT NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 90,
  base_pay INT NOT NULL DEFAULT 0,
  bonus INT NOT NULL DEFAULT 0,
  penalty INT NOT NULL DEFAULT 0,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  class_id INT REFERENCES classes(id) ON DELETE SET NULL,
  uploaded_by INT REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  academic_year VARCHAR(20) NOT NULL DEFAULT '2025-2026',
  subject_tag VARCHAR(80),
  grade_tag VARCHAR(40),
  week_unit VARCHAR(40),
  version VARCHAR(20) NOT NULL DEFAULT 'v1',
  lesson_date TEXT,
  original_filename VARCHAR(255) NOT NULL,
  stored_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120),
  file_size_bytes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
