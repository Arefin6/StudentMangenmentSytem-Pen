import type { PaginationMeta } from "../components/ui/Pagination";

export interface AssessmentSubmissionItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  fileName: string;
  fileMimeType: string;
  fileSize: number;
  submittedAt: string;
  isLate: boolean;
}

export interface AssessmentRecordItem {
  id: string;
  title: string;
  module: string;
  programmeId: string;
  programmeCode: string;
  programmeName: string;
  deadline: string;
  isPastDeadline: boolean;
  submissionsCount: number;
  submissions: AssessmentSubmissionItem[];
}

export interface ListAssessmentsResult {
  items: AssessmentRecordItem[];
  pagination: PaginationMeta;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
