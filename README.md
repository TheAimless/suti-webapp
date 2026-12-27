# SuTi Education — Internal Management System (`suti-webapp`)

Bilingual (**Vietnamese / English**) internal education management web application for **SuTi Education**, backed by **PostgreSQL (Drizzle ORM)**, **Firebase Authentication**, **Chart.js** analytics, and a secure assignment & worksheet file repository.

## Features

- **5 Role Views**: Manager (HQ), Branch Manager (branch-scoped), Assistant, Teacher, and Teaching Assistant (TA)
- **4 Class Divisions & 4 Branches + HQ**: Math & Natural Sciences, Online English, Offline English, 1-on-1 English across Headquarters, Thanh Xuân (`TX`), Cầu Giấy (`CG`), Hà Đông (`HD`), and Bắc Từ Liêm (`BTL`)
- **Instant Bilingual Switcher (`VI | EN`)**: Persisted in `localStorage`, translating navigation, filters, Chart.js graphs, tables, forms, modals, and toasts without reloading
- **Tuition & 1-on-1 Session Tracking**: Auto-calculated payment totals (`fee × sessions × (1 - discount%)`), payment status confirmation, and automatic remaining session balance updates
- **Operational Alerts & Attendance**: Automatic detection of students missing 2+ (Warning) or 3+ (Critical) consecutive homework sessions with real UTF-8 CSV export
- **Timesheets & Payroll**: Inline editable Bonus (`Thưởng`) and Penalty (`Phạt`) fields with live Net Pay (`Thực lĩnh`) calculation and Manager approval
- **Assignments & Worksheets Repository**: Upload `.docx`, `.doc`, `.pdf`, `.xlsx`, `.xls`, `.png`, `.jpg` (up to 15 MB) tagged by academic year, class, subject, grade, week/unit, and version

## Localhost Setup (Linux & Windows)

Requires **Node.js 24 LTS (or 22+)** and **Docker Desktop / Docker Engine**.

1. Copy `.env.example` to `.env` and set `SQL_PASSWORD` and `SQL_ADMIN_PASSWORD`.
2. **Linux**:
   ```bash
   chmod +x install-linux.sh
   ./install-linux.sh
   ```
3. **Windows**:
   Double-click `install-windows.bat` or run it from Command Prompt inside the project folder.
4. Open `http://localhost:3000` (and verify database status at `http://localhost:3000/api/health`).

## Localhost Guest Mode (No Google Sign-In Required)

To run locally with pre-populated demo data without signing in via Google, edit `suti.config.json` in the project root:

```json
{
  "enableGuestMode": true,
  "autoLoginGuest": true
}
```

- Set `"enableGuestMode": true` to show a **Continue as Guest (Demo Data)** button on the login screen.
- Set `"autoLoginGuest": true` as well to enter Guest Mode automatically on load.
- You can also override these in `.env` with `ENABLE_GUEST_MODE=true` and `AUTO_LOGIN_GUEST=true`.
- Changes take effect immediately on page refresh without rebuilding, while all PostgreSQL `/api/*` endpoints remain protected by Firebase Authentication.

