import { EnrolmentStatus, Prisma } from "../src/generated/prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./api-error";

export interface CreateStudentInput {
  fullName: string;
  email: string;
  dateOfBirth: string; // YYYY-MM-DD or ISO string
  programmeId: string;
  academicYear: string;
  enrolmentStatus?: EnrolmentStatus;
}

export interface StudentFilters {
  q?: string;
  programmeId?: string;
  status?: string;
}

const VALID_STATUSES = new Set<string>(Object.values(EnrolmentStatus));

export function parseEnrolmentStatus(status?: string): EnrolmentStatus {
  if (!status || status === "ALL") {
    throw new AppError("Invalid enrolment status.", 400, "INVALID_STATUS");
  }
  if (!VALID_STATUSES.has(status)) {
    throw new AppError(
      `Enrolment status must be one of: ${Array.from(VALID_STATUSES).join(", ")}.`,
      400,
      "INVALID_STATUS",
    );
  }
  return status as EnrolmentStatus;
}

function formatStudentCode(year: number, seq: number): string {
  return `SMS-${year}-${String(seq).padStart(4, "0")}`;
}

async function generateNextStudentCode(
  tx: Prisma.TransactionClient,
  year: number,
): Promise<string> {
  const prefix = `SMS-${year}-`;

  const latest = await tx.student.findFirst({
    where: {
      studentCode: { startsWith: prefix },
    },
    orderBy: {
      studentCode: "desc",
    },
    select: {
      studentCode: true,
    },
  });

  if (!latest) {
    return formatStudentCode(year, 1);
  }

  const parts = latest.studentCode.split("-");
  const lastSeq = Number.parseInt(parts[2] ?? "0", 10);
  const nextSeq = Number.isNaN(lastSeq) ? 1 : lastSeq + 1;

  return formatStudentCode(year, nextSeq);
}

export async function listStudents(filters: StudentFilters) {
  const where: Prisma.StudentWhereInput = {};

  if (filters.programmeId && filters.programmeId !== "ALL") {
    where.programmeId = filters.programmeId;
  }

  if (filters.status && filters.status !== "ALL") {
    if (!VALID_STATUSES.has(filters.status)) {
      throw new AppError("Invalid status filter.", 400, "INVALID_FILTER");
    }
    where.enrolmentStatus = filters.status as EnrolmentStatus;
  }

  const trimmedQuery = filters.q?.trim();
  if (trimmedQuery) {
    where.OR = [
      { fullName: { contains: trimmedQuery, mode: "insensitive" } },
      { studentCode: { contains: trimmedQuery, mode: "insensitive" } },
      { email: { contains: trimmedQuery, mode: "insensitive" } },
    ];
  }

  return prisma.student.findMany({
    where,
    include: {
      programme: {
        select: {
          id: true,
          code: true,
          name: true,
          tuitionFee: true,
          dueDate: true,
        },
      },
    },
    orderBy: {
      studentCode: "asc",
    },
  });
}

export async function enrollStudent(input: CreateStudentInput) {
  const fullName = input.fullName?.trim();
  const email = input.email?.trim().toLowerCase();
  const academicYear = input.academicYear?.trim();
  const programmeId = input.programmeId?.trim();

  if (!fullName || fullName.length < 2) {
    throw new AppError(
      "Full name is required (at least 2 characters).",
      400,
      "VALIDATION_ERROR",
    );
  }
  if (!email || !email.includes("@")) {
    throw new AppError(
      "A valid student email is required.",
      400,
      "VALIDATION_ERROR",
    );
  }
  if (!programmeId) {
    throw new AppError(
      "Programme selection is required.",
      400,
      "VALIDATION_ERROR",
    );
  }
  if (!academicYear) {
    throw new AppError(
      "Academic year is required (e.g. 2026/2027).",
      400,
      "VALIDATION_ERROR",
    );
  }

  const dob = new Date(input.dateOfBirth);
  if (!input.dateOfBirth || Number.isNaN(dob.getTime())) {
    throw new AppError(
      "A valid date of birth is required.",
      400,
      "VALIDATION_ERROR",
    );
  }

  const enrolmentStatus = input.enrolmentStatus
    ? parseEnrolmentStatus(input.enrolmentStatus)
    : EnrolmentStatus.ENROLLED;

  const programme = await prisma.programme.findUnique({
    where: { id: programmeId },
    select: { id: true },
  });

  if (!programme) {
    throw new AppError("Selected programme does not exist.", 404, "NOT_FOUND");
  }

  const year = new Date().getFullYear();
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const studentCode = await generateNextStudentCode(tx, year);

        return tx.student.create({
          data: {
            studentCode,
            fullName,
            email,
            dateOfBirth: dob,
            academicYear,
            enrolmentStatus,
            programmeId,
          },
          include: {
            programme: {
              select: {
                id: true,
                code: true,
                name: true,
                tuitionFee: true,
                dueDate: true,
              },
            },
          },
        });
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const target = Array.isArray(err.meta?.target) ? err.meta.target : [];
        if (target.includes("email")) {
          throw new AppError(
            "A student with this email address is already enrolled.",
            409,
            "DUPLICATE_EMAIL",
          );
        }
        if (attempt < maxAttempts) {
          continue;
        }
      }
      throw err;
    }
  }

  throw new AppError(
    "Could not generate a unique student ID after multiple attempts.",
    409,
    "ID_GENERATION_CONFLICT",
  );
}
