"use client";

import { useCallback, useEffect, useState } from "react";

export type EnrolmentStatusValue =
  | "ENROLLED"
  | "DEFERRED"
  | "WITHDRAWN"
  | "COMPLETED";

export interface ProgrammeOption {
  id: string;
  code: string;
  name: string;
  tuitionFee: string;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  academicYear: string;
  enrolmentStatus: EnrolmentStatusValue;
  programmeId: string;
  programme: ProgrammeOption;
}

interface StudentEnrolmentClientProps {
  programmes: ProgrammeOption[];
  initialStudents: StudentRecord[];
  role: "staff" | "student";
}

const STATUS_STYLES: Record<EnrolmentStatusValue, string> = {
  ENROLLED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DEFERRED: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-blue-50 text-blue-700 border-blue-200",
  WITHDRAWN: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StudentEnrolmentClient({
  programmes,
  initialStudents,
  role,
}: StudentEnrolmentClientProps) {
  const [students, setStudents] = useState<StudentRecord[]>(initialStudents);
  const [query, setQuery] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Create form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [programmeId, setProgrammeId] = useState(programmes[0]?.id ?? "");
  const [enrolmentStatus, setEnrolmentStatus] =
    useState<EnrolmentStatusValue>("ENROLLED");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchFilteredStudents = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (programmeFilter !== "ALL") params.set("programmeId", programmeFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Failed to load students.");
        return;
      }
      setStudents(data.students ?? []);
    } catch {
      setErrorMsg("Network error while loading students.");
    } finally {
      setLoadingList(false);
    }
  }, [query, programmeFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchFilteredStudents();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchFilteredStudents]);

  async function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          dateOfBirth,
          academicYear,
          programmeId,
          enrolmentStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Could not enrol student.");
        return;
      }

      setSuccessMsg(
        `Enrolled ${data.student.fullName} with ID ${data.student.studentCode}.`,
      );
      setFullName("");
      setEmail("");
      setDateOfBirth("");
      await fetchFilteredStudents();
    } catch {
      setErrorMsg("Network error while enrolling student.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Student Enrolment
          </h1>
          <p className="text-sm text-slate-600">
            Register students with auto-generated IDs (`SMS-YYYY-NNNN`) and
            filter registry records.
          </p>
        </div>
        <span className="rounded-full border bg-white px-3 py-1 text-xs font-medium text-slate-700">
          Active View: {role === "staff" ? "Registry Staff" : "Student"}
        </span>
      </div>

      {role === "staff" ? (
        <form
          onSubmit={handleEnrollSubmit}
          className="rounded-xl border bg-white p-5 shadow-xs space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">
            New Student Enrolment
          </h2>

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {successMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ayesha Siddiqua"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ayesha@sms.edu"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Programme *
              </label>
              <select
                value={programmeId}
                onChange={(e) => setProgrammeId(e.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {programmes.map((prog) => (
                  <option key={prog.id} value={prog.id}>
                    {prog.code} — {prog.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Enrolment Status
              </label>
              <select
                value={enrolmentStatus}
                onChange={(e) =>
                  setEnrolmentStatus(e.target.value as EnrolmentStatusValue)
                }
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                <option value="ENROLLED">Enrolled</option>
                <option value="DEFERRED">Deferred</option>
                <option value="WITHDRAWN">Withdrawn</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Enrolling..." : "Enroll Student"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          Switch to <strong>Staff View</strong> in the top bar to register new
          students. In Student View, you can still search and browse enrolled
          records.
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="rounded-xl border bg-white p-4 shadow-xs space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID (SMS-2026-...), or email..."
            className="rounded-lg border px-3 py-2 text-sm"
          />

          <select
            value={programmeFilter}
            onChange={(e) => setProgrammeFilter(e.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Programmes</option>
            {programmes.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.code} — {prog.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="ENROLLED">Enrolled</option>
            <option value="DEFERRED">Deferred</option>
            <option value="WITHDRAWN">Withdrawn</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Student ID</th>
                <th className="py-2.5 pr-4">Full Name</th>
                <th className="py-2.5 pr-4">Programme</th>
                <th className="py-2.5 pr-4">Academic Year</th>
                <th className="py-2.5 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loadingList ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    No matching student records found.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900">
                      {student.studentCode}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">
                        {student.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {student.email}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {student.programme.code}
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {student.academicYear}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_STYLES[student.enrolmentStatus]
                        }`}
                      >
                        {student.enrolmentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
