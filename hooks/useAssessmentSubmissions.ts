"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaginationMeta } from "../components/ui/Pagination";
import type {
  AssessmentRecordItem,
  ListAssessmentsResult,
} from "../libs/assessment-types";

interface UseAssessmentSubmissionsParams {
  initialData: ListAssessmentsResult;
  defaultProgrammeId: string;
  defaultStudentId: string;
}

export function useAssessmentSubmissions({
  initialData,
  defaultProgrammeId,
  defaultStudentId,
}: UseAssessmentSubmissionsParams) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<AssessmentRecordItem[]>(initialData.items);
  const [pagination, setPagination] = useState<PaginationMeta>(
    initialData.pagination,
  );
  const [page, setPage] = useState<number>(initialData.pagination.page || 1);
  const pageSize = initialData.pagination.pageSize || 5;

  const [query, setQuery] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Staff create assessment state
  const [title, setTitle] = useState("");
  const [moduleName, setModuleName] = useState("");
  const [programmeId, setProgrammeId] = useState(defaultProgrammeId);
  const [deadline, setDeadline] = useState("");
  const [creatingAssessment, setCreatingAssessment] = useState(false);

  // Student file upload state
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(
    initialData.items[0]?.id ?? "",
  );
  const [studentId, setStudentId] = useState<string>(defaultStudentId);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAssessments = useCallback(
    async (targetPage: number) => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (programmeFilter !== "ALL")
          params.set("programmeId", programmeFilter);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/assessments?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data?.error?.message ?? "Failed to load assessments.");
          return;
        }

        const nextItems: AssessmentRecordItem[] = data.items ?? [];
        setItems(nextItems);
        if (data.pagination) {
          setPagination(data.pagination);
          setPage(data.pagination.page);
        }
        if (
          nextItems.length > 0 &&
          (!selectedAssessmentId ||
            !nextItems.some((item) => item.id === selectedAssessmentId))
        ) {
          setSelectedAssessmentId(nextItems[0].id);
        }
      } catch {
        setErrorMsg("Network error while loading assessments.");
      } finally {
        setLoadingList(false);
      }
    },
    [query, programmeFilter, pageSize, selectedAssessmentId],
  );

  useEffect(() => {
    setPage(1);
  }, [query, programmeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAssessments(page);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadAssessments, page]);

  async function handleCreateAssessment(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setCreatingAssessment(true);

    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          module: moduleName,
          programmeId,
          deadline,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Could not create assessment.");
        return;
      }

      setSuccessMsg(`Created assessment "${data.assessment.title}".`);
      setTitle("");
      setModuleName("");
      setDeadline("");
      setSelectedAssessmentId(data.assessment.id);
      setPage(1);
      await loadAssessments(1);
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating assessment.");
    } finally {
      setCreatingAssessment(false);
    }
  }

  async function handleUploadSubmission(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!file) {
      setErrorMsg("Please select a PDF or DOCX file before uploading.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("studentId", studentId);
      formData.set("file", file);

      const res = await fetch(
        `/api/assessments/${selectedAssessmentId}/submissions`,
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Submission upload failed.");
        return;
      }

      setSuccessMsg(
        data.submission.isLate
          ? `Submitted "${data.submission.fileName}" (flagged as LATE).`
          : `Submitted "${data.submission.fileName}" on time.`,
      );

      // Clear React file state and native <input type="file" /> value
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadAssessments(page);
      router.refresh();
    } catch {
      setErrorMsg("Network error while uploading submission.");
    } finally {
      setUploading(false);
    }
  }

  return {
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
    createForm: {
      title,
      setTitle,
      moduleName,
      setModuleName,
      programmeId,
      setProgrammeId,
      deadline,
      setDeadline,
      submitting: creatingAssessment,
      handleSubmit: handleCreateAssessment,
    },
    uploadForm: {
      fileInputRef,
      selectedAssessmentId,
      setSelectedAssessmentId,
      studentId,
      setStudentId,
      file,
      setFile,
      submitting: uploading,
      handleSubmit: handleUploadSubmission,
    },
  };
}
