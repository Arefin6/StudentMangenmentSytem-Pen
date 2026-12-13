# Student Management System (SMS)

A full-stack Student Management System built with Next.js (App Router), TypeScript, PostgreSQL, and Prisma 7 (`@prisma/adapter-pg`).

## Features

- **Role Separation (Staff View & Student View)**: Switch between Registry Staff and Student views across all modules via the role toggle (`?role=staff` / `?role=student`).
- **Student Enrolment (`/students`)**: Create and update student records with auto-generated `SMS-YYYY-NNNN` IDs, search, filter by programme or enrolment status, and paginate results.
- **Fees & Payments (`/fees`)**: Track programme tuition fees, paid amounts, remaining balances, overdue accounts, and record new payments with sequential `PAY-YYYY-NNNN` receipt references.
- **Assessments & Submissions (`/assessments`)**: Staff create assessments with titles, modules, and deadlines; students upload `.pdf` or `.docx` files stored on local disk (`storage/submissions/`, auto-creating folders if missing). Enforces one submission per student per assessment, allows resubmission before the deadline, and flags late submissions.
- **Results & Grading (`/results`)**: Record scores with automatic grade classification (`Distinction`, `Merit`, `Pass`, `Fail`), withhold or publish results (withheld results stay hidden from Student View), and download published results as `.pdf` files.

## Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/sms_db?schema=public"
```
