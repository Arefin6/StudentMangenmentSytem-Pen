import Link from "next/link";
import { getHomeDashboardData } from "../libs/dashboard-service";

interface HomePageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolved = await searchParams;
  const data = await getHomeDashboardData(resolved.role);
  const isStaff = data.role === "staff";
  const roleSuffix = isStaff ? "" : "?role=student";

  const modules = [
    {
      title: "Student Enrolment",
      href: `/students${roleSuffix}`,
      metric: `${data.counts.students} Students`,
      submetric: `${data.counts.programmes} Programmes`,
      description: isStaff
        ? "Create enrolments, update student records, search, filter, and paginate."
        : "Browse enrolled student records and academic programmes.",
    },
    {
      title: "Fees & Payments",
      href: `/fees${roleSuffix}`,
      metric: `$${data.financials.totalOutstanding} Due`,
      submetric: `${data.counts.overdueAccounts} Overdue`,
      description: isStaff
        ? `Collected $${data.financials.totalCollected} of $${data.financials.totalBilled} billed.`
        : "Review tuition balance, due dates, and payment receipts.",
    },
    {
      title: "Assessments & Submissions",
      href: `/assessments${roleSuffix}`,
      metric: `${data.counts.assessments} Assessments`,
      submetric: `${data.counts.submissions} Submissions`,
      description: isStaff
        ? "Create assessments with deadlines and download uploaded PDF/DOCX files."
        : "Upload PDF or DOCX submissions before or after deadlines.",
    },
    {
      title: "Results & Grading",
      href: `/results${roleSuffix}`,
      metric: isStaff
        ? `${data.counts.publishedResults} Published`
        : `${data.counts.publishedResults} Available`,
      submetric: isStaff
        ? `${data.counts.withheldResults} Withheld`
        : "Official PDF Download",
      description: isStaff
        ? "Grade scores, withhold or publish results, and generate result PDFs."
        : "View published grades and download official PDF statements.",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Main Hero & H1 */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-white p-6 shadow-xs">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Academic Registry Overview
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Student Management System
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            {isStaff
              ? "Live operational snapshot across student enrolment, tuition fee ledgers, assessment submissions, and published or withheld results."
              : "Live overview of programmes, assessment deadlines, and published results ready for PDF download."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
            Active View: {isStaff ? "Staff View" : "Student View"}
          </span>
          <Link
            href={isStaff ? "/?role=student" : "/"}
            className="rounded-lg border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Switch to {isStaff ? "Student View" : "Staff View"}
          </Link>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Total Students
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {data.counts.students}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Fees Collected
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700">
            ${data.financials.totalCollected}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Submissions Received
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {data.counts.submissions}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Published Results
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {data.counts.publishedResults}
          </p>
        </div>
      </div>

      {/* Workflow Navigation Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {modules.map((mod) => (
          <Link
            key={mod.title}
            href={mod.href}
            className="group flex flex-col justify-between rounded-xl border bg-white p-5 shadow-xs transition hover:border-slate-300 hover:bg-slate-50/50"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900 group-hover:underline">
                  {mod.title}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {mod.submetric}
                </span>
              </div>
              <p className="text-2xl font-semibold text-slate-900">
                {mod.metric}
              </p>
              <p className="text-sm text-slate-600">{mod.description}</p>
            </div>

            <div className="mt-4 pt-2 text-xs font-semibold text-slate-800">
              Open module →
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
