"use client";

import { Pagination, type PaginationMeta } from "./ui/Pagination";

import type {
  EnrolmentStatusValue,
  ProgrammeOption,
  StudentRecord,
} from "../libs/student-service";
import { useStudentEnrolment } from "@/hooks/UseStudentEnrollment";

interface StudentEnrolmentViewProps {
  programmes: ProgrammeOption[];
  initialStudents: StudentRecord[];
  initialPagination: PaginationMeta;
  role: "staff" | "student";
}

const STATUS_STYLES: Record<EnrolmentStatusValue, string> = {
  ENROLLED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DEFERRED: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-blue-50 text-blue-700 border-blue-200",
  WITHDRAWN: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StudentEnrolmentView({
  programmes,
  initialStudents,
  initialPagination,
  role,
}: StudentEnrolmentViewProps) {
  const {
    students,
    pagination,
    setPage,
    query,
    setQuery,
    programmeFilter,
    setProgrammeFilter,
    statusFilter,
    setStatusFilter,
    loadingList,
    form,
  } = useStudentEnrolment({
    programmes,
    initialStudents,
    initialPagination,
  });

  const isStaff = role === "staff";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Student Enrolment
          </h1>
          <p className="text-sm text-slate-600">
            Manage student records with auto-generated `SMS-YYYY-NNNN` IDs.
          </p>
        </div>
        <span className="rounded-full border bg-white px-3 py-1 text-xs font-medium text-slate-700">
          View: {isStaff ? "Registry Staff" : "Student"}
        </span>
      </div>

      {isStaff ? (
        <form
          onSubmit={form.handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {form.isEditing
                ? `Update Student (${form.editingStudentCode})`
                : "New Student Enrolment"}
            </h2>
            {form.isEditing && (
              <button
                type="button"
                onClick={form.cancelEditing}
                className="rounded-lg border px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {form.errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {form.errorMsg}
              {form.errorField ? ` (Field: ${form.errorField})` : ""}
            </div>
          )}

          {form.successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {form.successMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => form.setFullName(e.target.value)}
                placeholder="e.g. Ayesha Siddiqua"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => form.setEmail(e.target.value)}
                placeholder="ayesha@sms.edu"
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  form.errorField === "email" ? "border-rose-500" : ""
                }`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => form.setDateOfBirth(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Programme *
              </label>
              <select
                value={form.programmeId}
                onChange={(e) => form.setProgrammeId(e.target.value)}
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
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Academic Year *
              </label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={(e) => form.setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Enrolment Status
              </label>
              <select
                value={form.enrolmentStatus}
                onChange={(e) =>
                  form.setEnrolmentStatus(
                    e.target.value as EnrolmentStatusValue,
                  )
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

          <div className="flex justify-end gap-2">
            {form.isEditing && (
              <button
                type="button"
                onClick={form.cancelEditing}
                className="rounded-lg border px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={form.submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {form.submitting
                ? form.isEditing
                  ? "Updating..."
                  : "Enrolling..."
                : form.isEditing
                  ? "Save Changes"
                  : "Enroll Student"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          Switch to <strong>Staff View</strong> in the header to enrol or update
          student records.
        </div>
      )}

      <div className="space-y-4 rounded-xl border bg-white p-4 shadow-xs">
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
                {isStaff && <th className="py-2.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {loadingList ? (
                <tr>
                  <td
                    colSpan={isStaff ? 6 : 5}
                    className="py-6 text-center text-slate-500"
                  >
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={isStaff ? 6 : 5}
                    className="py-6 text-center text-slate-500"
                  >
                    No matching students found.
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
                    {isStaff && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => form.startEditingStudent(student)}
                          className="rounded-lg border bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          pagination={pagination}
          currentCount={students.length}
          loading={loadingList}
          onPageChange={setPage}
          itemLabel="students"
        />
      </div>
    </div>
  );
}
