"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaginationMeta } from "../components/ui/Pagination";
import type {
  FeesOverviewStats,
  ListFeeLedgerResult,
  PaymentRecordItem,
  StudentFeeSummary,
} from "../libs/fee-service";

interface UseFeesManagementParams {
  initialData: ListFeeLedgerResult;
}

function todayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useFeesManagement({ initialData }: UseFeesManagementParams) {
  const router = useRouter();

  const [items, setItems] = useState<StudentFeeSummary[]>(initialData.items);
  const [stats, setStats] = useState<FeesOverviewStats>(initialData.stats);
  const [recentPayments, setRecentPayments] = useState<PaymentRecordItem[]>(
    initialData.recentPayments,
  );
  const [pagination, setPagination] = useState<PaginationMeta>(
    initialData.pagination,
  );
  const [page, setPage] = useState<number>(initialData.pagination.page || 1);
  const pageSize = initialData.pagination.pageSize || 5;

  // Filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Payment form state
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialData.items.find((s) => Number(s.balanceRemaining) > 0)?.studentId ??
      initialData.items[0]?.studentId ??
      "",
  );
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState(todayDateInput);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadLedger = useCallback(
    async (targetPage: number) => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (programmeFilter !== "ALL")
          params.set("programmeId", programmeFilter);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/fees?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data?.error?.message ?? "Failed to load fee ledger.");
          return;
        }

        setItems(data.items ?? []);
        if (data.stats) setStats(data.stats);
        if (data.recentPayments) setRecentPayments(data.recentPayments);
        if (data.pagination) {
          setPagination(data.pagination);
          setPage(data.pagination.page);
        }
      } catch {
        setErrorMsg("Network error while loading fee records.");
      } finally {
        setLoadingList(false);
      }
    },
    [query, statusFilter, programmeFilter, pageSize],
  );

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, programmeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLedger(page);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadLedger, page]);

  function selectStudentForPayment(row: StudentFeeSummary) {
    setErrorMsg(null);
    setErrorField(null);
    setSuccessMsg(null);
    setSelectedStudentId(row.studentId);
    setAmount(Number(row.balanceRemaining) > 0 ? row.balanceRemaining : "");
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setErrorField(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/fees/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          amount,
          paidAt,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorField(data?.error?.field ?? null);
        setErrorMsg(data?.error?.message ?? "Could not record payment.");
        return;
      }

      setSuccessMsg(
        `Recorded $${data.payment.amount} for ${data.payment.studentName} (Ref: ${data.payment.referenceCode}).`,
      );
      setAmount("");
      setNotes("");

      await loadLedger(page);
      router.refresh();
    } catch {
      setErrorMsg("Network error while recording payment.");
    } finally {
      setSubmitting(false);
    }
  }

  return {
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
    paymentForm: {
      selectedStudentId,
      setSelectedStudentId,
      amount,
      setAmount,
      paidAt,
      setPaidAt,
      notes,
      setNotes,
      submitting,
      errorMsg,
      errorField,
      successMsg,
      handleSubmit: handleRecordPayment,
    },
  };
}
