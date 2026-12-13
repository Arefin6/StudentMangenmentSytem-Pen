import "server-only";
import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./api-error";
import type { PaginationMeta } from "../components/ui/Pagination";
import {
  classifyScore,
  type GradeClassification,
  type ListResultsResult,
  type PublishFilter,
  type ResultRecordItem,
} from "./result-types";

export { classifyScore };
export type {
  GradeClassification,
  ListResultsResult,
  PublishFilter,
  ResultRecordItem,
};

export interface ListResultsFilters {
  q?: string;
  programmeId?: string;
  publishStatus?: string;
  role?: "staff" | "student";
  page?: number;
  pageSize?: number;
}

export interface UpsertResultInput {
  studentId: string;
  assessmentId: string;
  score: number | string;
  isPublished?: boolean;
}

const resultWithRelationsArgs = {
  include: {
    student: {
      select: {
        studentCode: true,
        fullName: true,
        email: true,
      },
    },
    assessment: {
      select: {
        title: true,
        module: true,
        programme: {
          select: {
            code: true,
          },
        },
      },
    },
  },
} satisfies Prisma.ResultDefaultArgs;

type ResultWithRelations = Prisma.ResultGetPayload<
  typeof resultWithRelationsArgs
>;

function serializeResult(row: ResultWithRelations): ResultRecordItem {
  return {
    id: row.id,
    studentId: row.studentId,
    studentCode: row.student.studentCode,
    studentName: row.student.fullName,
    studentEmail: row.student.email,
    assessmentId: row.assessmentId,
    assessmentTitle: row.assessment.title,
    module: row.assessment.module,
    programmeCode: row.assessment.programme?.code || "200",
    score: Number(row.score).toFixed(2),
    classification: row.classification,
    isPublished: row.isPublished,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listResults(
  filters: ListResultsFilters,
): Promise<ListResultsResult> {
  const role = filters.role === "student" ? "student" : "staff";
  const where: Prisma.ResultWhereInput = {};

  // Students can only query published results; withheld records remain hidden
  if (role === "student") {
    where.isPublished = true;
  } else if (filters.publishStatus === "PUBLISHED") {
    where.isPublished = true;
  } else if (filters.publishStatus === "WITHHELD") {
    where.isPublished = false;
  }

  if (filters.programmeId && filters.programmeId !== "ALL") {
    where.assessment = {
      programmeId: filters.programmeId,
    };
  }

  const trimmedQuery = filters.q?.trim();
  if (trimmedQuery) {
    where.OR = [
      {
        student: {
          fullName: { contains: trimmedQuery, mode: "insensitive" },
        },
      },
      {
        student: {
          studentCode: { contains: trimmedQuery, mode: "insensitive" },
        },
      },
      {
        assessment: {
          title: { contains: trimmedQuery, mode: "insensitive" },
        },
      },
      {
        assessment: {
          module: { contains: trimmedQuery, mode: "insensitive" },
        },
      },
    ];
  }

  const requestedPage = Math.max(
    1,
    Number.isFinite(filters.page) ? Number(filters.page) : 1,
  );
  const pageSize = Math.min(
    50,
    Math.max(
      1,
      Number.isFinite(filters.pageSize) ? Number(filters.pageSize) : 5,
    ),
  );

  const [totalCount, publishedCount, withheldCount] = await Promise.all([
    prisma.result.count({ where }),
    prisma.result.count({
      where: {
        ...where,
        isPublished: true,
      },
    }),
    prisma.result.count({
      where: {
        ...where,
        isPublished: false,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const skip = (safePage - 1) * pageSize;

  const pageRows = await prisma.result.findMany({
    ...resultWithRelationsArgs,
    where,
    orderBy: [{ updatedAt: "desc" }],
    skip,
    take: pageSize,
  });

  const pagination: PaginationMeta = {
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
  };

  return {
    items: pageRows.map(serializeResult),
    pagination,
    summary: {
      totalRecords: totalCount,
      publishedCount,
      withheldCount,
    },
  };
}

export async function upsertResult(
  input: UpsertResultInput,
): Promise<ResultRecordItem> {
  const studentId = input.studentId?.trim();
  const assessmentId = input.assessmentId?.trim();

  if (!studentId) {
    throw new AppError(
      "Student is required.",
      400,
      "VALIDATION_ERROR",
      "studentId",
    );
  }
  if (!assessmentId) {
    throw new AppError(
      "Assessment is required.",
      400,
      "VALIDATION_ERROR",
      "assessmentId",
    );
  }

  const numericScore = Number(input.score);
  if (
    !Number.isFinite(numericScore) ||
    numericScore < 0 ||
    numericScore > 100
  ) {
    throw new AppError(
      "Score must be a number between 0 and 100.",
      400,
      "VALIDATION_ERROR",
      "score",
    );
  }

  const roundedScore = Number(numericScore.toFixed(2));
  const classification = classifyScore(roundedScore);
  const publishFlag = Boolean(input.isPublished);

  const [student, assessment] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true },
    }),
    prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: { id: true },
    }),
  ]);

  if (!student) {
    throw new AppError(
      "Student record not found.",
      404,
      "NOT_FOUND",
      "studentId",
    );
  }
  if (!assessment) {
    throw new AppError(
      "Assessment record not found.",
      404,
      "NOT_FOUND",
      "assessmentId",
    );
  }

  const saved = await prisma.result.upsert({
    ...resultWithRelationsArgs,
    where: {
      studentId_assessmentId: {
        studentId,
        assessmentId,
      },
    },
    update: {
      score: roundedScore.toFixed(2),
      classification,
      isPublished: publishFlag,
      publishedAt: publishFlag ? new Date() : null,
    },
    create: {
      studentId,
      assessmentId,
      score: roundedScore.toFixed(2),
      classification,
      isPublished: publishFlag,
      publishedAt: publishFlag ? new Date() : null,
    },
  });

  return serializeResult(saved);
}

export async function setResultPublishStatus(
  resultId: string,
  isPublished: boolean,
): Promise<ResultRecordItem> {
  const id = resultId?.trim();
  if (!id) {
    throw new AppError("Result ID is required.", 400, "VALIDATION_ERROR", "id");
  }

  const existing = await prisma.result.findUnique({
    where: { id },
    select: { id: true, publishedAt: true },
  });

  if (!existing) {
    throw new AppError("Result record not found.", 404, "NOT_FOUND", "id");
  }

  const updated = await prisma.result.update({
    ...resultWithRelationsArgs,
    where: { id },
    data: {
      isPublished,
      publishedAt: isPublished ? (existing.publishedAt ?? new Date()) : null,
    },
  });

  return serializeResult(updated);
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, "-")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export async function getPublishedResultForPdf(
  resultId: string,
  role: "staff" | "student",
): Promise<{ fileName: string; pdfBuffer: Buffer }> {
  const id = resultId?.trim();
  if (!id) {
    throw new AppError("Result ID is required.", 400, "VALIDATION_ERROR", "id");
  }

  const record = await prisma.result.findUnique({
    where: { id },
    include: {
      student: {
        select: {
          studentCode: true,
          fullName: true,
          email: true,
        },
      },
      assessment: {
        select: {
          title: true,
          module: true,
          programme: {
            select: {
              code: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!record) {
    throw new AppError("Result record not found.", 404, "NOT_FOUND", "id");
  }

  if (!record.isPublished) {
    throw new AppError(
      role === "student"
        ? "This result is currently withheld and cannot be downloaded yet."
        : "Publish the result before downloading the official transcript PDF.",
      403,
      "RESULT_WITHHELD",
      "isPublished",
    );
  }

  const formattedScore = Number(record.score).toFixed(2);
  const publishedDate = record.publishedAt
    ? record.publishedAt.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const lines = [
    "STUDENT MANAGEMENT SYSTEM - OFFICIAL RESULT STATEMENT",
    "------------------------------------------------------------",
    `Student Name:      ${record.student.fullName}`,
    `Student ID:        ${record.student.studentCode}`,
    `Student Email:     ${record.student.email}`,
    `Programme:         ${record.assessment.programme?.code} - ${record.assessment.programme?.name}`,
    `Module:            ${record.assessment.module}`,
    `Assessment:        ${record.assessment.title}`,
    "------------------------------------------------------------",
    `Final Score:       ${formattedScore} / 100.00`,
    `Classification:    ${record.classification}`,
    `Publication State: PUBLISHED (Released ${publishedDate})`,
    "------------------------------------------------------------",
    "Generated by SMS Registry Module",
  ];

  const textOps = [
    "BT",
    "/F1 12 Tf",
    "50 740 Td",
    "18 TL",
    ...lines.map((line, index) =>
      index === 0
        ? `(${escapePdfText(line)}) Tj`
        : `T* (${escapePdfText(line)}) Tj`,
    ),
    "ET",
  ].join("\n");

  const streamLength = Buffer.byteLength(textOps, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${streamLength} >>\nstream\n${textOps}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const safeCode = record.student.studentCode.replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${safeCode}-result.pdf`;

  return {
    fileName,
    pdfBuffer: Buffer.from(pdf, "utf8"),
  };
}
