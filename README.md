<div align="center">

<img src="public/logo.png" alt="JIIMS logo" width="96" />

# JIIMS — Jamia Islamia Ihya-ul-Uloom Management System

**An offline desktop management system for a madrassa: students, teachers, staff, attendance, results and Urdu reports, all in one app.**

![Electron](https://img.shields.io/badge/Electron-30-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-offline-003B57?logo=sqlite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Platform](https://img.shields.io/badge/platform-Windows-0078D6?logo=windows&logoColor=white)

<img src="docs/screenshots/dashboard.png" alt="JIIMS dashboard" width="900" />

</div>

> **Note:** every screenshot in this README uses fictional demo data. No real student, teacher or staff record is included in this repository.

## About

JIIMS was built for **Jamia Islamia Ihya-ul-Uloom**, a madrassa in Hasilpur, Pakistan, to replace paper registers. It is in daily use, managing records for around 270 students.

It is designed around how a madrassa actually works:

- **Fully offline.** Everything runs on one Windows PC with a local SQLite database. No internet or server is needed.
- **Urdu first.** Names, addresses and remarks are entered in Urdu. Printed reports come out properly right-to-left in Nastaliq script, with the font built into the app.
- **Hijri calendar.** Attendance, admissions and results are dated in the Islamic calendar alongside the Gregorian one. The administration sets the current Hijri date, as is done locally.
- **Two departments.** Hifz ul Quran and Dars-e-Nizami have their own classes, attendance sessions and exam types.

## Features

### Students
- Admission form with Urdu and English names, photo, contact details, and both Hijri and Gregorian admission dates
- Classes grouped by department, with live search across all records
- Student profile with tabs for attendance, results, a progress graph, a timeline and printable reports
- Promotion between classes, with history kept
- Status changes: **Completed** or **Partially Completed**, with the date and remarks; alumni stay on record and are never deleted

### Teachers and staff
- Teacher records with CNIC, phone, address, department and assigned classes
- Workers and non-teaching staff (administrator, muezzin, cook, guard and so on) with designation and joining date

### Attendance
- Session-based marking: Hifz classes take morning and afternoon attendance, Dars-e-Nizami classes take morning, afternoon and evening
- Teacher attendance twice a day
- Class and teacher history by Hijri date, plus vacation periods
- Dashboard trend for the last 30 days

### Results
- Hifz exams (Mid, Final, Board) and Dars-e-Nizami exams (Sessionals 1–3, Final)
- Bulk mark entry per class, with automatic percentages
- Per-student progress graph across exams

### Reports (print or save as PDF, in Urdu or English)
- General list of active students, grouped by class
- Alumni report: completed, partially completed and left students, with last class, phone, status, date and remarks
- Class reports for active or completed students, with phone and address
- Teacher list, staff list and class summary
- Student report card with attendance summary, calendar and results

### Administration
- **Notice generator** with the institution's letterhead, adjustable font size and signature
- **Backup and restore:** automatic daily backup at 8 PM, the last 30 kept, plus manual backups and restoring from a file
- **Recycle bin** for deleted records, **activity log** of every change, and **global search**
- **Hijri calendar settings:** set today's Hijri date and whether each month has 29 or 30 days

## Screenshots

| | |
|---|---|
| **Students:** grouped by class, with search and filters<br><img src="docs/screenshots/students.png" alt="Students list" /> | **Admission form:** Urdu input with Hijri and Gregorian dates<br><img src="docs/screenshots/add-student.png" alt="Add student form" /> |
| **Student profile**<br><img src="docs/screenshots/student-profile.png" alt="Student profile" /> | **Student attendance history**<br><img src="docs/screenshots/student-attendance.png" alt="Student attendance tab" /> |
| **Marking attendance by session**<br><img src="docs/screenshots/attendance.png" alt="Attendance marking" /> | **Class attendance history**<br><img src="docs/screenshots/attendance-history.png" alt="Class attendance history" /> |
| **Exam results**<br><img src="docs/screenshots/results.png" alt="Results" /> | **Teachers**<br><img src="docs/screenshots/teachers.png" alt="Teachers" /> |
| **Classes by department**<br><img src="docs/screenshots/classes.png" alt="Classes" /> | **Workers and staff**<br><img src="docs/screenshots/workers.png" alt="Workers" /> |
| **Report options**<br><img src="docs/screenshots/reports.png" alt="Reports page" /> | **Notice generator**<br><img src="docs/screenshots/notice.png" alt="Notice generator" /> |
| **Backup and restore**<br><img src="docs/screenshots/backup.png" alt="Backup page" /> | **Hijri calendar settings**<br><img src="docs/screenshots/hijri-calendar.png" alt="Hijri calendar settings" /> |

### Printed reports

Urdu reports are laid out right-to-left, with Urdu headings and connected Nastaliq lettering. Numbers, phone numbers and dates stay left-to-right so they read correctly.

| | |
|---|---|
| **Alumni report** (Urdu)<br><img src="docs/screenshots/report-alumni-urdu.png" alt="Alumni report in Urdu" /> | **Class report** (Urdu)<br><img src="docs/screenshots/report-class-urdu.png" alt="Class report in Urdu" /> |
| **Active students, grouped by class** (Urdu)<br><img src="docs/screenshots/report-active-students-urdu.png" alt="Active students report in Urdu" /> | **Student report card** (Urdu)<br><img src="docs/screenshots/report-student-card-urdu.png" alt="Student report card in Urdu" /> |
| **Teacher list** (English)<br><img src="docs/screenshots/report-teachers-english.png" alt="Teacher list in English" /> | |

## Tech stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 30 |
| Interface | React 18, TypeScript, Tailwind CSS, Zustand, Recharts, Lucide icons |
| Data | SQLite through Prisma ORM 5 |
| Build | Vite 5 with vite-plugin-electron, electron-builder |
| Backups | archiver and unzipper (zip of the database and uploaded photos) |
| Urdu printing | Embedded Noto Nastaliq Urdu font (SIL Open Font License) |

## Architecture

```mermaid
flowchart LR
  subgraph Renderer["Renderer — React + TypeScript"]
    Pages["Pages<br/>(Students, Attendance, Results, Reports…)"]
    Store["Zustand store"]
    Print["Print popups<br/>(RTL HTML → print / PDF)"]
  end
  Preload["preload.ts<br/>window.electronAPI"]
  subgraph Main["Electron main process"]
    IPC["IPC handlers<br/>(student, teacher, class, attendance,<br/>result, report, backup…)"]
    Services["Services<br/>(business rules, logging)"]
    Init["dbInit<br/>CREATE TABLE IF NOT EXISTS + column migrations"]
  end
  DB[("SQLite<br/>%APPDATA%\\JIIMS\\database.db")]
  Backups[("Backups<br/>zip: database + photos")]

  Pages --> Store
  Pages --> Preload
  Print -.-> Pages
  Preload -- "ipcRenderer.invoke" --> IPC
  IPC --> Services --> DB
  Init --> DB
  Services --> Backups
```

- The renderer never touches the database directly. Every call goes through a typed IPC API exposed by the preload script, and returns `{ success, data }` or `{ success: false, error }`.
- **Safe upgrades:** on startup, `electron/dbInit.ts` creates any missing tables and adds new columns with `ALTER TABLE`. New versions therefore open older databases and older backups without data loss.
- **Damage-tolerant reads:** the installed database has no foreign-key constraints, so related records are loaded separately. A missing class or teacher never stops a list or report from opening.

## Project structure

```
jiims/
├── electron/
│   ├── main.ts            # App window, data folder, startup, auto-backup schedule
│   ├── preload.ts         # Secure bridge: window.electronAPI
│   ├── dbInit.ts          # Table creation and backward-compatible migrations
│   ├── ipc/               # One IPC module per feature
│   └── services/          # Business logic (students, attendance, results, backup…)
├── src/
│   ├── pages/             # Screens (Dashboard, Students, Attendance, Reports…)
│   ├── components/        # Layout and shared UI
│   ├── store/             # Zustand app store
│   ├── utils/printReport.ts   # Shared RTL/Urdu print helpers
│   └── assets/fonts/      # Embedded Urdu font + licence
├── prisma/schema.prisma   # Data model
├── scripts/postbuild.js   # Copies the Prisma client into the packaged app
└── docs/screenshots/      # Images used in this README
```

## Getting started

### Requirements
- Windows 10 or 11 (the packaged build targets Windows x64)
- Node.js 18 or newer, with npm

### Run in development

```bash
npm install            # also runs "prisma generate"
npm run dev            # starts Vite and opens the Electron window
```

In development, the database is created as `database.db` in the project folder. It is ignored by git.

### Build the Windows app

Open **Command Prompt as Administrator** (electron-builder needs it to create symbolic links), then run:

```bat
cd path\to\jiims
npm install
npm run build
```

The app is created at `release\win-unpacked\JIIMS.exe`. Copy the whole `win-unpacked` folder to the target PC and run `JIIMS.exe`; no installer is needed.

### Where data is stored

| What | Location |
|---|---|
| Database | `%APPDATA%\JIIMS\database.db` |
| Photos | `%APPDATA%\JIIMS\uploads\` |
| Backups | `%APPDATA%\JIIMS\backups\` (daily at 8 PM, last 30 kept) |

Replacing the app folder with a newer build keeps all data, because data lives in `%APPDATA%`, not next to the app.

## Author

Built by **Muhammad Huzaifa** ([@HuzaifaisChaudhary](https://github.com/HuzaifaisChaudhary)) for Jamia Islamia Ihya-ul-Uloom, Hasilpur.

## License

Copyright © Muhammad Huzaifa. All rights reserved. The source is shared for viewing; please ask before reusing it.

The bundled Noto Nastaliq Urdu font is licensed under the SIL Open Font License 1.1 (see `src/assets/fonts/OFL.txt`).
