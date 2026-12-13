"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaginationMeta } from "../components/ui/Pagination";
import {
  classifyScore,
  type ListResultsResult,
  type ResultRecordItem,
} from "../libs/result-types";

interface UseResultsManagementParams {
  initialData: ListResultsResult;
  defaultStudentId: string;
  defaultAssessmentId: string;
  role: "staff" | "student";
}

export function useResultsManagement({
  initialData,
  defaultStudentId,
  defaultAssessmentId,
  role,
}: UseResultsManagementParams) {
  const router = useRouter();

  const [items, setItems] = useState<ResultRecordItem[]>(initialData.items);
  const [summary, setSummary] = useState(initialData.summary);
  const [pagination, setPagination] = useState<PaginationMeta>(
    initialData.pagination,
  );
  const [page, setPage] = useState<number>(initialData.pagination.page || 1);
  const pageSize = initialData.pagination.pageSize || 5;

  const [query, setQuery] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [publishFilter, setPublishFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Staff grade form state
  const [studentId, setStudentId] = useState(defaultStudentId);
  const [assessmentId, setAssessmentId] = useState(defaultAssessmentId);
  const [score, setScore] = useState("");
  const [isPublished, setIsPublished] = useState(false); // Defaults to withheld until staff publishes
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const parsedScore = Number(score);
  const previewClassification =
    score.trim() !== "" &&
    Number.isFinite(parsedScore) &&
    parsedScore >= 0 &&
    parsedScore <= 100
      ? classifyScore(parsedScore)
      : null;

  const loadResults = useCallback(
    async (targetPage: number) => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (programmeFilter !== "ALL")
          params.set("programmeId", programmeFilter);
        if (role === "staff" && publishFilter !== "ALL") {
          params.set("publishStatus", publishFilter);
        }
        params.set("role", role);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/results?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data?.error?.message ?? "Failed to load results.");
          return;
        }

        setItems(data.items ?? []);
        if (data.summary) setSummary(data.summary);
        if (data.pagination) {
          setPagination(data.pagination);
          setPage(data.pagination.page);
        }
      } catch {
        setErrorMsg("Network error while loading results.");
      } finally {
        setLoadingList(false);
      }
    },
    [query, programmeFilter, publishFilter, role, pageSize],
  );

  useEffect(() => {
    setPage(1);
  }, [query, programmeFilter, publishFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadResults(page);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadResults, page]);

  async function handleSaveResult(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          assessmentId,
          score,
          isPublished,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Could not save result.");
        return;
      }

      setSuccessMsg(
        isPublished
          ? `Published result (${data.result.score}% - ${data.result.classification}) for ${data.result.studentName}.`
          : `Saved withheld result (${data.result.score}% - ${data.result.classification}) for ${data.result.studentName}.`,
      );
      setScore("");
      setIsPublished(false);
      setPage(1);
      await loadResults(1);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving result.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTogglePublish(row: ResultRecordItem) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setTogglingId(row.id);

    const nextPublish = !row.isPublished;

    try {
      const res = await fetch(`/api/results/${row.id}/publish`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: nextPublish }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Could not update publish state.");
        return;
      }

      setSuccessMsg(
        nextPublish
          ? `Result published for ${row.studentName} (${row.assessmentTitle}).`
          : `Result withheld for ${row.studentName} (${row.assessmentTitle}).`,
      );
      await loadResults(page);
      router.refresh();
    } catch {
      setErrorMsg("Network error while updating publish status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDownloadPdf(row: ResultRecordItem) {
    setErrorMsg(null);
    setDownloadingId(row.id);

    try {
      const res = await fetch(`/api/results/${row.id}/pdf?role=${role}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setErrorMsg(errData?.error?.message ?? "Unable to download PDF.");
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${row.studentCode}-result.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setErrorMsg("Network error while downloading result PDF.");
    } finally {
      setDownloadingId(null);
    }
  }

  return {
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
    form: {
      studentId,
      setStudentId,
      assessmentId,
      setAssessmentId,
      score,
      setScore,
      isPublished,
      setIsPublished,
      previewClassification,
      submitting,
      handleSubmit: handleSaveResult,
    },
  };
}
