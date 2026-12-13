import "server-only";
import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./api-error";
import {
  deleteSubmissionFile,
  readSubmissionFile,
  saveSubmissionFile,
} from "./storage-service";
import type { PaginationMeta } from "../components/ui/Pagination";
import type {
  AssessmentRecordItem,
  AssessmentSubmissionItem,
  ListAssessmentsResult,
} from "./assessment-types";

export type {
  AssessmentRecordItem,
  AssessmentSubmissionItem,
  ListAssessmentsResult,
};

export interface CreateAssessmentInput {
  title: string;
  module: string;
  programmeId: string;
  deadline: string;
}

export interface ListAssessmentsFilters {
  q?: string;
  programmeId?: string;
  page?: number;
  pageSize?: number;
}

const assessmentWithRelationsArgs = {
  include: {
    programme: {
      select: {
        id: true,
        code: true,
        name: true,
      },
    },
    submissions: {
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        submittedAt: "desc" as const,
      },
    },
  },
} satisfies Prisma.AssessmentDefaultArgs;

type AssessmentWithRelations = Prisma.AssessmentGetPayload<
  typeof assessmentWithRelationsArgs
>;

function serializeAssessment(
  row: AssessmentWithRelations,
  nowMs: number,
): AssessmentRecordItem {
  const deadlineMs = row.deadline.getTime();

  return {
    id: row.id,
    title: row.title,
    module: row.module,
    programmeId: row.programme?.id || "200",
    programmeCode: row.programme?.code || "N/A",
    programmeName: row.programme?.name || "N/A",
    deadline: row.deadline.toISOString(),
    isPastDeadline: nowMs > deadlineMs,
    submissionsCount: row.submissions.length,
    submissions: row.submissions.map((sub) => ({
      id: sub.id,
      studentId: sub.student.id,
      studentCode: sub.student.studentCode,
      studentName: sub.student.fullName,
      studentEmail: sub.student.email,
      fileName: sub.fileName,
      fileMimeType: sub.fileMimeType,
      fileSize: sub.fileSize,
      submittedAt: sub.submittedAt.toISOString(),
      isLate: sub.isLate,
    })),
  };
}

export async function listAssessments(
  filters: ListAssessmentsFilters,
): Promise<ListAssessmentsResult> {
  const where: Prisma.AssessmentWhereInput = {};

  if (filters.programmeId && filters.programmeId !== "ALL") {
    where.programmeId = filters.programmeId;
  }

  const trimmedQuery = filters.q?.trim();
  if (trimmedQuery) {
    where.OR = [
      { title: { contains: trimmedQuery, mode: "insensitive" } },
      { module: { contains: trimmedQuery, mode: "insensitive" } },
      {
        programme: {
          code: { contains: trimmedQuery, mode: "insensitive" },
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

  const totalCount = await prisma.assessment.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const skip = (safePage - 1) * pageSize;

  const rows = await prisma.assessment.findMany({
    ...assessmentWithRelationsArgs,
    where,
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
    skip,
    take: pageSize,
  });

  const nowMs = Date.now();
  const pagination: PaginationMeta = {
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
  };

  return {
    items: rows.map((r) => serializeAssessment(r, nowMs)),
    pagination,
  };
}

export async function createAssessment(
  input: CreateAssessmentInput,
): Promise<AssessmentRecordItem> {
  const title = input.title?.trim();
  const moduleName = input.module?.trim();
  const programmeId = input.programmeId?.trim();

  if (!title || title.length < 2) {
    throw new AppError(
      "Assessment title must be at least 2 characters.",
      400,
      "VALIDATION_ERROR",
      "title",
    );
  }
  if (!moduleName || moduleName.length < 2) {
    throw new AppError(
      "Module name is required.",
      400,
      "VALIDATION_ERROR",
      "module",
    );
  }
  if (!programmeId) {
    throw new AppError(
      "Programme is required.",
      400,
      "VALIDATION_ERROR",
      "programmeId",
    );
  }

  const deadlineDate = new Date(input.deadline);
  if (!input.deadline || Number.isNaN(deadlineDate.getTime())) {
    throw new AppError(
      "A valid submission deadline is required.",
      400,
      "VALIDATION_ERROR",
      "deadline",
    );
  }

  const programme = await prisma.programme.findUnique({
    where: { id: programmeId },
    select: { id: true },
  });
  if (!programme) {
    throw new AppError(
      "Selected programme does not exist.",
      404,
      "NOT_FOUND",
      "programmeId",
    );
  }

  const created = await prisma.assessment.create({
    ...assessmentWithRelationsArgs,
    data: {
      title,
      module: moduleName,
      programmeId,
      deadline: deadlineDate,
    },
  });

  return serializeAssessment(created, Date.now());
}

export async function submitAssessmentFile(params: {
  assessmentId: string;
  studentId: string;
  file: File;
}): Promise<AssessmentSubmissionItem> {
  const assessmentId = params.assessmentId?.trim();
  const studentId = params.studentId?.trim();

  if (!assessmentId) {
    throw new AppError(
      "Assessment is required.",
      400,
      "VALIDATION_ERROR",
      "assessmentId",
    );
  }
  if (!studentId) {
    throw new AppError(
      "Student is required.",
      400,
      "VALIDATION_ERROR",
      "studentId",
    );
  }

  const [assessment, student, existingSubmission] = await Promise.all([
    prisma.assessment.findUnique({
      where: { id: assessmentId },
      select: { id: true, deadline: true },
    }),
    prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, studentCode: true, fullName: true, email: true },
    }),
    prisma.submission.findUnique({
      where: {
        studentId_assessmentId: {
          studentId,
          assessmentId,
        },
      },
      select: {
        id: true,
        storagePath: true,
      },
    }),
  ]);

  if (!assessment) {
    throw new AppError(
      "Assessment not found.",
      404,
      "NOT_FOUND",
      "assessmentId",
    );
  }
  if (!student) {
    throw new AppError(
      "Student record not found.",
      404,
      "NOT_FOUND",
      "studentId",
    );
  }

  const now = new Date();
  const isLate = now.getTime() > assessment.deadline.getTime();

  // Resubmission is allowed only before the deadline
  if (existingSubmission && isLate) {
    throw new AppError(
      "Resubmission is closed because the submission deadline has passed.",
      400,
      "RESUBMISSION_CLOSED",
      "file",
    );
  }

  // Write file to disk first (creates folder automatically if missing)
  const savedFile = await saveSubmissionFile({
    assessmentId,
    studentId,
    file: params.file,
  });

  try {
    const upserted = await prisma.submission.upsert({
      where: {
        studentId_assessmentId: {
          studentId,
          assessmentId,
        },
      },
      update: {
        fileName: savedFile.fileName,
        fileMimeType: savedFile.fileMimeType,
        fileSize: savedFile.fileSize,
        storagePath: savedFile.storagePath,
        submittedAt: now,
        isLate,
      },
      create: {
        assessmentId,
        studentId,
        fileName: savedFile.fileName,
        fileMimeType: savedFile.fileMimeType,
        fileSize: savedFile.fileSize,
        storagePath: savedFile.storagePath,
        submittedAt: now,
        isLate,
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    // Remove previous file on valid pre-deadline resubmission
    if (existingSubmission?.storagePath) {
      await deleteSubmissionFile(existingSubmission.storagePath);
    }

    return {
      id: upserted.id,
      studentId: upserted.student.id,
      studentCode: upserted.student.studentCode,
      studentName: upserted.student.fullName,
      studentEmail: upserted.student.email,
      fileName: upserted.fileName,
      fileMimeType: upserted.fileMimeType,
      fileSize: upserted.fileSize,
      submittedAt: upserted.submittedAt.toISOString(),
      isLate: upserted.isLate,
    };
  } catch (err) {
    // Avoid orphaned file on disk if DB write fails
    await deleteSubmissionFile(savedFile.storagePath);
    throw err;
  }
}

export async function getSubmissionDownloadPayload(
  submissionId: string,
): Promise<{
  fileName: string;
  fileMimeType: string;
  buffer: Buffer;
}> {
  const id = submissionId?.trim();
  if (!id) {
    throw new AppError(
      "Submission ID is required.",
      400,
      "VALIDATION_ERROR",
      "id",
    );
  }

  const submission = await prisma.submission.findUnique({
    where: { id },
    select: {
      fileName: true,
      fileMimeType: true,
      storagePath: true,
    },
  });

  if (!submission) {
    throw new AppError("Submission not found.", 404, "NOT_FOUND", "id");
  }

  const { buffer } = await readSubmissionFile(submission.storagePath);

  return {
    fileName: submission.fileName,
    fileMimeType: submission.fileMimeType,
    buffer,
  };
}
