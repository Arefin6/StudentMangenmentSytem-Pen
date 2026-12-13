"use client";

import { Pagination } from "./ui/Pagination";
import { useAssessmentSubmissions } from "../hooks/useAssessmentSubmissions";
import {
  formatFileSize,
  type ListAssessmentsResult,
} from "../libs/assessment-types";

export interface AssessmentProgrammeOption {
  id: string;
  code: string;
  name: string;
}

export interface AssessmentStudentOption {
  id: string;
  studentCode: string;
  fullName: string;
}

interface AssessmentsViewProps {
  initialData: ListAssessmentsResult;
  programmes: AssessmentProgrammeOption[];
  students: AssessmentStudentOption[];
  role: "staff" | "student";
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AssessmentsView({
  initialData,
  programmes,
  students,
  role,
}: AssessmentsViewProps) {
  const isStaff = role === "staff";

  const {
    items,
    pagination,
    setPage,
    query,
    setQuery,
    programmeFilter,
    setProgrammeFilter,
    loadingList,
    errorMsg,
    successMsg,
    createForm,
    uploadForm,
  } = useAssessmentSubmissions({
    initialData,
    defaultProgrammeId: programmes[0]?.id ?? "",
    defaultStudentId: students[0]?.id ?? "",
  });

  const activeAssessment = items.find(
    (a) => a.id === uploadForm.selectedAssessmentId,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Assessments & Submissions
          </h1>
          <p className="text-sm text-slate-600">
            {isStaff
              ? "Create assessments, track deadlines, and download student PDF/DOCX submissions."
              : "Upload PDF or DOCX submissions (resubmit before deadline; late submissions are flagged)."}
          </p>
        </div>
        <span className="rounded-full border bg-white px-3 py-1 text-xs font-medium text-slate-700">
          View: {isStaff ? "Registry Staff" : "Student"}
        </span>
      </div>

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

      {/* Staff: Create Assessment Form */}
      {isStaff && (
        <form
          onSubmit={createForm.handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Create New Assessment
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Title *
              </label>
              <input
                type="text"
                required
                value={createForm.title}
                onChange={(e) => createForm.setTitle(e.target.value)}
                placeholder="e.g. Distributed Systems Lab"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Module *
              </label>
              <input
                type="text"
                required
                value={createForm.moduleName}
                onChange={(e) => createForm.setModuleName(e.target.value)}
                placeholder="e.g. CS402"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Programme *
              </label>
              <select
                value={createForm.programmeId}
                onChange={(e) => createForm.setProgrammeId(e.target.value)}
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
                Submission Deadline *
              </label>
              <input
                type="datetime-local"
                required
                value={createForm.deadline}
                onChange={(e) => createForm.setDeadline(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={createForm.submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createForm.submitting ? "Creating..." : "Create Assessment"}
            </button>
          </div>
        </form>
      )}

      {/* Student: File Upload Form */}
      {!isStaff && (
        <form
          onSubmit={uploadForm.handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Submit Assessment File (PDF or DOCX)
              </h2>
              <p className="text-xs text-slate-500">
                One submission per student per assessment. Resubmit before
                deadline to replace your file.
              </p>
            </div>
            {activeAssessment && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  activeAssessment.isPastDeadline
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                }`}
              >
                {activeAssessment.isPastDeadline
                  ? "Past Deadline (Late Flag Applies)"
                  : "Open Before Deadline"}
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Student *
              </label>
              <select
                value={uploadForm.studentId}
                onChange={(e) => uploadForm.setStudentId(e.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.studentCode} — {st.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Assessment *
              </label>
              <select
                value={uploadForm.selectedAssessmentId}
                onChange={(e) =>
                  uploadForm.setSelectedAssessmentId(e.target.value)
                }
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {items.map((asmt) => (
                  <option key={asmt.id} value={asmt.id}>
                    {asmt.programmeCode} · {asmt.title} ({asmt.module})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                File (.pdf or .docx, max 10 MB) *
              </label>
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) =>
                  uploadForm.setFile(e.target.files?.[0] ?? null)
                }
                className="w-full rounded-lg border bg-white px-3 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-slate-700"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploadForm.submitting || items.length === 0}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {uploadForm.submitting ? "Uploading..." : "Upload Submission"}
            </button>
          </div>
        </form>
      )}

      {/* Search, Filter & Assessments List */}
      <div className="space-y-4 rounded-xl border bg-white p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by assessment title or module..."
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
        </div>

        {loadingList ? (
          <div className="py-6 text-center text-sm text-slate-500">
            Loading assessments...
          </div>
        ) : items.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No assessments found.
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((assessment) => (
              <div
                key={assessment.id}
                className="space-y-3 rounded-xl border p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {assessment.title}
                      </h3>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                        {assessment.programmeCode} · {assessment.module}
                      </span>
                      {assessment.isPastDeadline ? (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                          Deadline Passed
                        </span>
                      ) : (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Open
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Deadline: {formatDateTime(assessment.deadline)} ·{" "}
                      {assessment.submissionsCount} submission(s)
                    </p>
                  </div>
                </div>

                {assessment.submissions.length > 0 && (
                  <div className="overflow-x-auto border-t pt-3">
                    <table className="w-full text-left text-xs">
                      <thead className="text-slate-500">
                        <tr>
                          <th className="py-1.5 pr-3">Student</th>
                          <th className="py-1.5 pr-3">File</th>
                          <th className="py-1.5 pr-3">Submitted</th>
                          <th className="py-1.5 pr-3">Timeliness</th>
                          <th className="py-1.5 text-right">Download</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {assessment.submissions.map((sub) => (
                          <tr key={sub.id}>
                            <td className="py-2 pr-3 font-medium text-slate-900">
                              {sub.studentName}{" "}
                              <span className="font-mono text-slate-500">
                                ({sub.studentCode})
                              </span>
                            </td>
                            <td className="py-2 pr-3 text-slate-700">
                              {sub.fileName}{" "}
                              <span className="text-slate-400">
                                ({formatFileSize(sub.fileSize)})
                              </span>
                            </td>
                            <td className="py-2 pr-3 text-slate-600">
                              {formatDateTime(sub.submittedAt)}
                            </td>
                            <td className="py-2 pr-3">
                              {sub.isLate ? (
                                <span className="inline-block rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-700">
                                  LATE
                                </span>
                              ) : (
                                <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                                  ON TIME
                                </span>
                              )}
                            </td>
                            <td className="py-2 text-right">
                              <a
                                href={`/api/submissions/${sub.id}/download`}
                                className="inline-block rounded border bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Download
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <Pagination
          pagination={pagination}
          currentCount={items.length}
          loading={loadingList}
          onPageChange={setPage}
          itemLabel="assessments"
        />
      </div>
    </div>
  );
}
