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

function toDateInputValue(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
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

  const [query, setQuery] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingList, setLoadingList] = useState(false);

  // Create / Edit form state
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editingStudentCode, setEditingStudentCode] = useState<string | null>(
    null,
  );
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

  useEffect(() => {
    setPage(1);
  }, [query, programmeFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents(page);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadStudents, page]);

  function resetForm() {
    setEditingStudentId(null);
    setEditingStudentCode(null);
    setFullName("");
    setEmail("");
    setDateOfBirth("");
    setAcademicYear("2026/2027");
    setProgrammeId(programmes[0]?.id ?? "");
    setEnrolmentStatus("ENROLLED");
  }

  function startEditingStudent(student: StudentRecord) {
    setErrorMsg(null);
    setErrorField(null);
    setSuccessMsg(null);
    setEditingStudentId(student.id);
    setEditingStudentCode(student.studentCode);
    setFullName(student.fullName);
    setEmail(student.email);
    setDateOfBirth(toDateInputValue(student.dateOfBirth));
    setAcademicYear(student.academicYear);
    setProgrammeId(student.programmeId);
    setEnrolmentStatus(student.enrolmentStatus);
  }

  function cancelEditing() {
    setErrorMsg(null);
    setErrorField(null);
    resetForm();
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setErrorField(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const isEditing = Boolean(editingStudentId);
    const endpoint = isEditing
      ? `/api/students/${editingStudentId}`
      : "/api/students";
    const method = isEditing ? "PATCH" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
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
        setErrorMsg(
          data?.error?.message ??
            (isEditing
              ? "Could not update student record."
              : "Could not create student record."),
        );
        return;
      }

      const targetPage = isEditing ? page : 1;
      setSuccessMsg(
        isEditing
          ? `Updated ${data.student.fullName} (${data.student.studentCode}).`
          : `Created ${data.student.fullName} (${data.student.studentCode}).`,
      );

      resetForm();
      setPage(targetPage);
      await loadStudents(targetPage);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving student record.");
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
      isEditing: Boolean(editingStudentId),
      editingStudentCode,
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
      startEditingStudent,
      cancelEditing,
      handleSubmit: handleFormSubmit,
    },
  };
}
