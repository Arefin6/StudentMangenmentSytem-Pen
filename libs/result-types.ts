import type { PaginationMeta } from "../components/ui/Pagination";

export type GradeClassification = "Distinction" | "Merit" | "Pass" | "Fail";
export type PublishFilter = "ALL" | "PUBLISHED" | "WITHHELD";

export interface ResultRecordItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  assessmentId: string;
  assessmentTitle: string;
  module: string;
  programmeCode: string;
  score: string;
  classification: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ListResultsResult {
  items: ResultRecordItem[];
  pagination: PaginationMeta;
  summary: {
    totalRecords: number;
    publishedCount: number;
    withheldCount: number;
  };
}

export function classifyScore(score: number): GradeClassification {
  if (score >= 70) return "Distinction";
  if (score >= 60) return "Merit";
  if (score >= 40) return "Pass";
  return "Fail";
}
