import { EnrolmentStatus, Prisma } from "../src/generated/prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./api-error";
import type { PaginationMeta } from "../components/ui/Pagination";

export type EnrolmentStatusValue =
  | "ENROLLED"
  | "DEFERRED"
  | "WITHDRAWN"
  | "COMPLETED";

export interface UpdateStudentInput {
  fullName: string;
  email: string;
  dateOfBirth: string;
  programmeId: string;
  academicYear: string;
  enrolmentStatus: EnrolmentStatusValue;
}

export interface ProgrammeOption {
  id: string;
  code: string;
  name: string;
  tuitionFee: string;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  academicYear: string;
  enrolmentStatus: EnrolmentStatusValue;
  programmeId: string;
  programme: ProgrammeOption;
}

export interface CreateStudentInput {
  fullName: string;
  email: string;
  dateOfBirth: string;
  programmeId: string;
  academicYear: string;
  enrolmentStatus?: EnrolmentStatusValue;
}

export interface StudentFilters {
  q?: string;
  programmeId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface ListStudentsResult {
  students: StudentRecord[];
  pagination: PaginationMeta;
}

const VALID_STATUSES = new Set<string>(Object.values(EnrolmentStatus));

function formatStudentCode(year: number, seq: number): string {
  return `SMS-${year}-${String(seq).padStart(4, "0")}`;
}

async function generateNextStudentCode(
  tx: Prisma.TransactionClient,
  year: number,
): Promise<string> {
  const prefix = `SMS-${year}-`;

  const latest = await tx.student.findFirst({
    where: { studentCode: { startsWith: prefix } },
    orderBy: { studentCode: "desc" },
    select: { studentCode: true },
  });

  if (!latest) {
    return formatStudentCode(year, 1);
  }

  const seqPart = latest.studentCode.split("-")[2] ?? "0";
  const parsed = Number.parseInt(seqPart, 10);
  const nextSeq = Number.isNaN(parsed) ? 1 : parsed + 1;

  return formatStudentCode(year, nextSeq);
}

function serializeStudent(row: {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  dateOfBirth: Date;
  academicYear: string;
  enrolmentStatus: EnrolmentStatus;
  programmeId: string;
  programme: {
    id: string;
    code: string;
    name: string;
    tuitionFee: Prisma.Decimal;
  };
}): StudentRecord {
  return {
    id: row.id,
    studentCode: row.studentCode,
    fullName: row.fullName,
    email: row.email,
    dateOfBirth: row.dateOfBirth.toISOString(),
    academicYear: row.academicYear,
    enrolmentStatus: row.enrolmentStatus,
    programmeId: row.programmeId,
    programme: {
      id: row.programme.id,
      code: row.programme.code,
      name: row.programme.name,
      tuitionFee: row.programme.tuitionFee.toString(),
    },
  };
}

export async function listStudents(
  filters: StudentFilters,
): Promise<ListStudentsResult> {
  const where: Prisma.StudentWhereInput = {};

  if (filters.programmeId && filters.programmeId !== "ALL") {
    where.programmeId = filters.programmeId;
  }

  if (filters.status && filters.status !== "ALL") {
    if (!VALID_STATUSES.has(filters.status)) {
      throw new AppError(
        "Invalid enrolment status filter.",
        400,
        "INVALID_FILTER",
        "status",
      );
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

  const totalCount = await prisma.student.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const skip = (safePage - 1) * pageSize;

  const rows = await prisma.student.findMany({
    where,
    include: {
      programme: {
        select: {
          id: true,
          code: true,
          name: true,
          tuitionFee: true,
        },
      },
    },
    orderBy: { studentCode: "asc" },
    skip,
    take: pageSize,
  });

  return {
    students: rows.map(serializeStudent),
    pagination: {
      page: safePage,
      pageSize,
      totalCount,
      totalPages,
    },
  };
}

export async function enrollStudent(
  input: CreateStudentInput,
): Promise<StudentRecord> {
  const fullName = input.fullName?.trim();
  const email = input.email?.trim().toLowerCase();
  const academicYear = input.academicYear?.trim();
  const programmeId = input.programmeId?.trim();

  if (!fullName || fullName.length < 2) {
    throw new AppError(
      "Full name must be at least 2 characters.",
      400,
      "VALIDATION_ERROR",
      "fullName",
    );
  }
  if (!email || !email.includes("@")) {
    throw new AppError(
      "Please enter a valid email address.",
      400,
      "VALIDATION_ERROR",
      "email",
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
  if (!academicYear) {
    throw new AppError(
      "Academic year is required.",
      400,
      "VALIDATION_ERROR",
      "academicYear",
    );
  }

  const dob = new Date(input.dateOfBirth);
  if (!input.dateOfBirth || Number.isNaN(dob.getTime())) {
    throw new AppError(
      "Valid date of birth is required.",
      400,
      "VALIDATION_ERROR",
      "dateOfBirth",
    );
  }

  const rawStatus = input.enrolmentStatus ?? "ENROLLED";
  if (!VALID_STATUSES.has(rawStatus)) {
    throw new AppError(
      "Invalid enrolment status.",
      400,
      "VALIDATION_ERROR",
      "enrolmentStatus",
    );
  }

  const programme = await prisma.programme.findUnique({
    where: { id: programmeId },
    select: { id: true },
  });
  if (!programme) {
    throw new AppError(
      "Selected programme was not found.",
      404,
      "NOT_FOUND",
      "programmeId",
    );
  }

  const year = new Date().getFullYear();
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const studentCode = await generateNextStudentCode(tx, year);

        return tx.student.create({
          data: {
            studentCode,
            fullName,
            email,
            dateOfBirth: dob,
            academicYear,
            enrolmentStatus: rawStatus as EnrolmentStatus,
            programmeId,
          },
          include: {
            programme: {
              select: {
                id: true,
                code: true,
                name: true,
                tuitionFee: true,
              },
            },
          },
        });
      });

      return serializeStudent(created);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const target = Array.isArray(err.meta?.target) ? err.meta.target : [];
        if (target.includes("email")) {
          throw new AppError(
            "A student with that email already exists.",
            409,
            "DUPLICATE_FIELD",
            "email",
          );
        }
        if (target.includes("studentCode") && attempt < maxAttempts) {
          continue;
        }
      }
      throw err;
    }
  }

  throw new AppError(
    "Unable to generate a unique studentCode right now.",
    409,
    "ID_CONFLICT",
    "studentCode",
  );
}
export async function getStudentById(
  studentId: string,
): Promise<StudentRecord> {
  const id = studentId?.trim();
  if (!id) {
    throw new AppError(
      "Student ID is required.",
      400,
      "VALIDATION_ERROR",
      "id",
    );
  }

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      programme: {
        select: {
          id: true,
          code: true,
          name: true,
          tuitionFee: true,
        },
      },
    },
  });

  if (!student) {
    throw new AppError("Student record was not found.", 404, "NOT_FOUND", "id");
  }

  return serializeStudent(student);
}

export async function updateStudent(
  studentId: string,
  input: UpdateStudentInput,
): Promise<StudentRecord> {
  const id = studentId?.trim();
  if (!id) {
    throw new AppError(
      "Student ID is required.",
      400,
      "VALIDATION_ERROR",
      "id",
    );
  }

  const fullName = input.fullName?.trim();
  const email = input.email?.trim().toLowerCase();
  const academicYear = input.academicYear?.trim();
  const programmeId = input.programmeId?.trim();

  if (!fullName || fullName.length < 2) {
    throw new AppError(
      "Full name must be at least 2 characters.",
      400,
      "VALIDATION_ERROR",
      "fullName",
    );
  }
  if (!email || !email.includes("@")) {
    throw new AppError(
      "Please enter a valid email address.",
      400,
      "VALIDATION_ERROR",
      "email",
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
  if (!academicYear) {
    throw new AppError(
      "Academic year is required.",
      400,
      "VALIDATION_ERROR",
      "academicYear",
    );
  }

  const dob = new Date(input.dateOfBirth);
  if (!input.dateOfBirth || Number.isNaN(dob.getTime())) {
    throw new AppError(
      "Valid date of birth is required.",
      400,
      "VALIDATION_ERROR",
      "dateOfBirth",
    );
  }

  if (!VALID_STATUSES.has(input.enrolmentStatus)) {
    throw new AppError(
      "Invalid enrolment status.",
      400,
      "VALIDATION_ERROR",
      "enrolmentStatus",
    );
  }

  const [existingStudent, programme] = await Promise.all([
    prisma.student.findUnique({ where: { id }, select: { id: true } }),
    prisma.programme.findUnique({
      where: { id: programmeId },
      select: { id: true },
    }),
  ]);

  if (!existingStudent) {
    throw new AppError("Student record was not found.", 404, "NOT_FOUND", "id");
  }
  if (!programme) {
    throw new AppError(
      "Selected programme was not found.",
      404,
      "NOT_FOUND",
      "programmeId",
    );
  }

  try {
    const updated = await prisma.student.update({
      where: { id },
      data: {
        fullName,
        email,
        dateOfBirth: dob,
        academicYear,
        enrolmentStatus: input.enrolmentStatus as EnrolmentStatus,
        programmeId,
      },
      include: {
        programme: {
          select: {
            id: true,
            code: true,
            name: true,
            tuitionFee: true,
          },
        },
      },
    });

    return serializeStudent(updated);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const target = Array.isArray(err.meta?.target) ? err.meta.target : [];
      if (target.includes("email")) {
        throw new AppError(
          "A student with that email already exists.",
          409,
          "DUPLICATE_FIELD",
          "email",
        );
      }
    }
    throw err;
  }
}
