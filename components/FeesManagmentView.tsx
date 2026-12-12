"use client";

import { Pagination } from "./ui/Pagination";

import type { FeeStatus, ListFeeLedgerResult } from "../libs/fee-service";
import { useFeesManagement } from "@/hooks/useFeesManagment";

export interface FeeProgrammeOption {
  id: string;
  code: string;
  name: string;
}

export interface FeeStudentSelectOption {
  id: string;
  studentCode: string;
  fullName: string;
  programmeCode: string;
}

interface FeesManagementViewProps {
  initialData: ListFeeLedgerResult;
  programmes: FeeProgrammeOption[];
  studentOptions: FeeStudentSelectOption[];
  role: "staff" | "student";
}

const FEE_STATUS_STYLES: Record<FeeStatus, string> = {
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  OVERDUE: "bg-rose-50 text-rose-700 border-rose-200",
  PARTIAL: "bg-amber-50 text-amber-700 border-amber-200",
  UNPAID: "bg-slate-100 text-slate-700 border-slate-200",
};

function formatDisplayDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function FeesManagementView({
  initialData,
  programmes,
  studentOptions,
  role,
}: FeesManagementViewProps) {
  const {
    items,
    stats,
    recentPayments,
    pagination,
    setPage,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    programmeFilter,
    setProgrammeFilter,
    loadingList,
    selectStudentForPayment,
    paymentForm,
  } = useFeesManagement({ initialData });

  const isStaff = role === "staff";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Fees & Payments
          </h1>
          <p className="text-sm text-slate-600">
            Track programme tuition balances, overdue accounts, and payment
            receipts.
          </p>
        </div>
        <span className="rounded-full border bg-white px-3 py-1 text-xs font-medium text-slate-700">
          View: {isStaff ? "Registry Staff" : "Student"}
        </span>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Total Billed
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            ${stats.totalBilled}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Total Collected
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700">
            ${stats.totalCollected}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Outstanding Balance
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            ${stats.totalOutstanding}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-500">
            Overdue Accounts
          </p>
          <p className="mt-1 text-2xl font-semibold text-rose-600">
            {stats.overdueCount}
          </p>
        </div>
      </div>

      {/* Staff-only Payment Recording Form */}
      {isStaff ? (
        <form
          onSubmit={paymentForm.handleSubmit}
          className="space-y-4 rounded-xl border bg-white p-5 shadow-xs"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Record Tuition Payment
            </h2>
            <p className="text-xs text-slate-500">
              Generates a unique receipt reference (`PAY-YYYY-NNNN`) and updates
              remaining balance automatically.
            </p>
          </div>

          {paymentForm.errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {paymentForm.errorMsg}
            </div>
          )}

          {paymentForm.successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {paymentForm.successMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Student *
              </label>
              <select
                required
                value={paymentForm.selectedStudentId}
                onChange={(e) =>
                  paymentForm.setSelectedStudentId(e.target.value)
                }
                className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {studentOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.studentCode} — {st.fullName} ({st.programmeCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Amount ($) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={paymentForm.amount}
                onChange={(e) => paymentForm.setAmount(e.target.value)}
                placeholder="e.g. 1200.00"
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  paymentForm.errorField === "amount" ? "border-rose-500" : ""
                }`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Payment Date *
              </label>
              <input
                type="date"
                required
                value={paymentForm.paidAt}
                onChange={(e) => paymentForm.setPaidAt(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={paymentForm.notes}
                onChange={(e) => paymentForm.setNotes(e.target.value)}
                placeholder="e.g. Bank transfer / Term 2"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={paymentForm.submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {paymentForm.submitting ? "Recording..." : "Record Payment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
          Switch to <strong>Staff View</strong> in the header to record new
          tuition payments.
        </div>
      )}

      {/* Student Fee Ledger Table */}
      <div className="space-y-4 rounded-xl border bg-white p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student name, ID, or email..."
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
            <option value="ALL">All Fee Statuses</option>
            <option value="OVERDUE">Overdue</option>
            <option value="PARTIAL">Partial</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PAID">Paid in Full</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 pr-4">Programme</th>
                <th className="py-2.5 pr-4 text-right">Tuition</th>
                <th className="py-2.5 pr-4 text-right">Paid</th>
                <th className="py-2.5 pr-4 text-right">Due Payment</th>
                <th className="py-2.5 pr-4">Due Date</th>
                <th className="py-2.5 pr-4">Status</th>
                {isStaff && <th className="py-2.5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {loadingList ? (
                <tr>
                  <td
                    colSpan={isStaff ? 8 : 7}
                    className="py-6 text-center text-slate-500"
                  >
                    Loading fee ledger...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={isStaff ? 8 : 7}
                    className="py-6 text-center text-slate-500"
                  >
                    No matching fee accounts found.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr
                    key={row.studentId}
                    className={
                      row.isOverdue
                        ? "bg-rose-50/40 hover:bg-rose-50/70"
                        : "hover:bg-slate-50/70"
                    }
                  >
                    <td className="py-3 pr-4">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {row.studentCode}
                      </div>
                      <div className="font-medium text-slate-900">
                        {row.fullName}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {row.programmeCode}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-slate-700">
                      ${row.tuitionFee}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-emerald-700">
                      ${row.totalPaid}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900">
                      ${row.balanceRemaining}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {formatDisplayDate(row.dueDate)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          FEE_STATUS_STYLES[row.feeStatus]
                        }`}
                      >
                        {row.feeStatus}
                      </span>
                    </td>
                    {isStaff && (
                      <td className="py-3 text-right">
                        {Number(row.balanceRemaining) > 0 ? (
                          <button
                            type="button"
                            onClick={() => selectStudentForPayment(row)}
                            className="rounded-lg border bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Pay Balance
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Settled
                          </span>
                        )}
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
          currentCount={items.length}
          loading={loadingList}
          onPageChange={setPage}
          itemLabel="accounts"
        />
      </div>

      {/* Recent Payment Receipts */}
      <div className="space-y-3 rounded-xl border bg-white p-4 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Recent Payment Receipts
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Reference</th>
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Programme</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Notes</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-500">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                recentPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-slate-900">
                      {payment.referenceCode}
                    </td>
                    <td className="py-2.5 pr-4">
                      {payment.studentName}{" "}
                      <span className="font-mono text-xs text-slate-500">
                        ({payment.studentCode})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {payment.programmeCode}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {formatDisplayDate(payment.paidAt)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {payment.notes ?? "—"}
                    </td>
                    <td className="py-2.5 text-right font-mono font-medium text-emerald-700">
                      +${payment.amount}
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
