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

## How to Run Locally

1.Clone the repository and install dependencies

```
git clone https://github.com/Arefin6/StudentMangenmentSytem-Pen
cd StudentMangenmentSytem-Pen
npm install
```

2. Configure environment variables
   Create .env in the project root and set DATABASE_URL to your PostgreSQL connection string.

3. Generate Prisma Client and sync the database schema

```
npx prisma generate
npx prisma db push
```

4. Seed the database with demo data
```
npx prisma db seed
```

Seeds 2+ programmes, 5+ students (SMS-2026-0001 onward), fee payment records, assessments, and sample published/withheld results.

5.Start the development server
```npm run dev```
Open http://localhost:3000.

## Project Structure
```
prisma/
  schema.prisma        # Prisma 7 configuration
  models/              # Modular Prisma schema models
  seed.ts              # Demo data seed script
storage/
  submissions/         # Local storage for uploaded student PDF/DOCX files
src/
  app/                 # Next.js App Router pages and API routes
  components/          # UI components
  hooks/               # Client-side state and data-fetching hooks
  libs/                # Server-only domain services and shared client types
```
## How AI Was Used During the Build

**Architecture & Scaffolding**: Used AI to structure clean separation between server-only service layers, API route handlers, client hooks, and presentational components.

**Edge-Case & Domain Logic**: Collaborated with AI on sequential ID generation (SMS-YYYY-NNNN, PAY-YYYY-NNNN), overpayment checks, pre-deadline resubmission rules, withheld result visibility filtering, and raw PDF stream generation.

**Debugging & Refinement**: Iteratively tested each workflow against PostgreSQL and the browser UI, manually resolving Prisma 7 payload typing, client/server import boundaries, file storage cleanup, and dynamic route handling.
````
