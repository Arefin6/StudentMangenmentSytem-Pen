"use client";

import { Pagination } from "./ui/Pagination";

import type { ListResultsResult } from "../libs/result-service";
import { useResultsManagement } from "@/hooks/useResultsManagment";

export interface ResultProgrammeOption {
  id: string;
  code: string;
  name: string;
}

export interface ResultStudentOption {
  id: string;
  studentCode: string;
  fullName: string;
}

export interface ResultAssessmentOption {
  id: string;
  title: string;
  module: string;
  programmeCode: string;
}

interface ResultsManagementViewProps {
  initialData: ListResultsResult;
  programmes: ResultProgrammeOption[];
  students: ResultStudentOption[];
  assessments: ResultAssessmentOption[];
  role: "staff" | "student";
}

export function ResultsManagementView({
  initialData,
  programmes,
  students,
  assessments,
  role,
}: ResultsManagementViewProps) {
  const isStaff = role === "staff";

  const {
    items,
    summary,
    pagination,
    setPage,
    query,
    setQuery,
    programmeFilter,
    setProgrammeFilter,
    publishFilter,
    setPublishFilter,
    loadingList,
    togglingId,
    downloadingId,
    errorMsg,
    successMsg,
    handleTogglePublish,
    handleDownloadPdf,
    form,
  } = useResultsManagement({
    initialData,
    defaultStudentId: students[0]?.id ?? "",
    defaultAssessmentId: assessments[0]?.id ?? "",
    role,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Results & Grading
          </h1>
          <p className="text-sm text-slate-600">
            {isStaff
              ? "Record scores, withhold or publish results, and export PDF statements."
              : "View published assessment results and download official PDF result sheets."}
          </p>
        </div>
        <span className="rounded-full border bg-white px-3 py-1 text-xs font-medium text-slate-700">
          View: {isStaff ? "Registry Staff" : "Student"}
        </span>
      </div>

      {/* Status Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            {isStaff ? "Visible Result Records" : "Published Results"}
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {isStaff ? summary.totalRecords : summary.publishedCount}
          </p>
        </div>

        {isStaff ? (
          <>
            <div className="rounded-xl border bg-white p-4 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-500">
                Published (Visible to Students)
              </p>
              <p className="mt-1 text-2xl font-semibold text-emerald-700">
                {summary.publishedCount}
              </p>
            </div>
            <div className="rounded-xl border bg-white p-4 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-500">
                Withheld (Hidden from Students)
              </p>
              <p className="mt-1 text-2xl font-semibold text-amber-700">
                {summary.withheldCount}
              </p>
            </div>
          </>
        ) : (
          <div className="rounded-xl border bg-white p-4 shadow-xs sm:col-span-2">
            <p className="text-xs font-medium uppercase text-slate-500">
              Publication Rule
            </p>
            <p className="mt-1 text-sm text-slate-700">
              Withheld results remain hidden until released by Registry Staff.
              Published results include a direct PDF download.
            </p>
          </div>
        )}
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

      {/* Staff Grading & Withhold Form */}
      {isStaff && (
        <form
          onSubmit={form.handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Record or Update Assessment Grade
            </h2>
            {form.previewClassification && (
              <span className="rounded-full border bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                Classification: {form.previewClassification}
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Student *
              </label>
              <select
                required
                value={form.studentId}
                onChange={(e) => form.setStudentId(e.target.value)}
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
                required
                value={form.assessmentId}
                onChange={(e) => form.setAssessmentId(e.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {assessments.map((asmt) => (
                  <option key={asmt.id} value={asmt.id}>
                    {asmt.programmeCode}: {asmt.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Score (0 - 100) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                required
                value={form.score}
                onChange={(e) => form.setScore(e.target.value)}
                placeholder="e.g. 74.50"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => form.setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>
                  {form.isPublished
                    ? "Publish immediately"
                    : "Withhold (keep hidden from students)"}
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={form.submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {form.submitting ? "Saving..." : "Save Result"}
            </button>
          </div>
        </form>
      )}

      {/* Search, Filter & Results Table */}
      <div className="space-y-4 rounded-xl border bg-white p-4 shadow-xs">
        <div
          className={`grid gap-3 ${
            isStaff ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, ID, assessment, or module..."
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

          {isStaff && (
            <select
              value={publishFilter}
              onChange={(e) => setPublishFilter(e.target.value)}
              className="rounded-lg border bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All Publication States</option>
              <option value="PUBLISHED">Published</option>
              <option value="WITHHELD">Withheld</option>
            </select>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 pr-4">Assessment</th>
                <th className="py-2.5 pr-4 text-right">Score</th>
                <th className="py-2.5 pr-4">Classification</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loadingList ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Loading results...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    {isStaff
                      ? "No result records match your filter."
                      : "No published results available yet."}
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {row.studentCode}
                      </div>
                      <div className="font-medium text-slate-900">
                        {row.studentName}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">
                        {row.assessmentTitle}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.programmeCode} · {row.module}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900">
                      {row.score}%
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {row.classification}
                    </td>
                    <td className="py-3 pr-4">
                      {row.isPublished ? (
                        <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Published
                        </span>
                      ) : (
                        <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                          Withheld
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {isStaff && (
                          <button
                            type="button"
                            disabled={togglingId === row.id}
                            onClick={() => handleTogglePublish(row)}
                            className="rounded-lg border bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            {togglingId === row.id
                              ? "Updating..."
                              : row.isPublished
                                ? "Withhold"
                                : "Publish"}
                          </button>
                        )}

                        {row.isPublished ? (
                          <button
                            type="button"
                            disabled={downloadingId === row.id}
                            onClick={() => handleDownloadPdf(row)}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {downloadingId === row.id
                              ? "Generating PDF..."
                              : "Download PDF"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Withheld
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          pagination={pagination}
          currentCount={items.length}
          loading={loadingList}
          onPageChange={setPage}
          itemLabel="results"
        />
      </div>
    </div>
  );
}
