"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaginationMeta } from "../components/ui/Pagination";
import type {
  EnrolmentStatusValue,
  ProgrammeOption,
  StudentRecord,
} from "../libs/student-service";

interface UseStudentEnrolmentParams {
  programmes: ProgrammeOption[];
  initialStudents: StudentRecord[];
  initialPagination: PaginationMeta;
}

export function useStudentEnrolment({
  programmes,
  initialStudents,
  initialPagination,
}: UseStudentEnrolmentParams) {
  const router = useRouter();

  const [students, setStudents] = useState<StudentRecord[]>(initialStudents);
  const [pagination, setPagination] =
    useState<PaginationMeta>(initialPagination);
  const [page, setPage] = useState<number>(initialPagination.page || 1);
  const pageSize = initialPagination.pageSize || 5;

  // Search & filter state
  const [query, setQuery] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [programmeId, setProgrammeId] = useState(programmes[0]?.id ?? "");
  const [enrolmentStatus, setEnrolmentStatus] =
    useState<EnrolmentStatusValue>("ENROLLED");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadStudents = useCallback(
    async (targetPage: number) => {
      setLoadingList(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (programmeFilter !== "ALL")
          params.set("programmeId", programmeFilter);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/students?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data?.error?.message ?? "Failed to load students.");
          return;
        }

        setStudents(data.students ?? []);
        if (data.pagination) {
          setPagination(data.pagination);
          setPage(data.pagination.page);
        }
      } catch {
        setErrorMsg("Network error while fetching students.");
      } finally {
        setLoadingList(false);
      }
    },
    [query, programmeFilter, statusFilter, pageSize],
  );

  // Reset to page 1 when filters/search change
  useEffect(() => {
    setPage(1);
  }, [query, programmeFilter, statusFilter]);

  // Debounced fetch on page or filter change
  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents(page);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadStudents, page]);

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setErrorField(null);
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
        setErrorField(data?.error?.field ?? null);
        setErrorMsg(data?.error?.message ?? "Could not create student record.");
        return;
      }

      setSuccessMsg(
        `Created ${data.student.fullName} (${data.student.studentCode}).`,
      );
      setFullName("");
      setEmail("");
      setDateOfBirth("");

      // Refresh list immediately to page 1 and sync server state
      setPage(1);
      await loadStudents(1);
      router.refresh();
    } catch {
      setErrorMsg("Network error while creating student record.");
    } finally {
      setSubmitting(false);
    }
  }

  return {
    students,
    pagination,
    page,
    setPage,
    query,
    setQuery,
    programmeFilter,
    setProgrammeFilter,
    statusFilter,
    setStatusFilter,
    loadingList,
    form: {
      fullName,
      setFullName,
      email,
      setEmail,
      dateOfBirth,
      setDateOfBirth,
      academicYear,
      setAcademicYear,
      programmeId,
      setProgrammeId,
      enrolmentStatus,
      setEnrolmentStatus,
      submitting,
      errorMsg,
      errorField,
      successMsg,
      handleSubmit: handleCreateStudent,
    },
  };
}
