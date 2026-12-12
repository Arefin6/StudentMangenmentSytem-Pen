import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./api-error";
import type { PaginationMeta } from "../components/ui/Pagination";

export type FeeStatus = "PAID" | "OVERDUE" | "PARTIAL" | "UNPAID";

export interface PaymentRecordItem {
  id: string;
  referenceCode: string;
  amount: string;
  paidAt: string;
  notes: string | null;
  studentId: string;
  studentCode: string;
  studentName: string;
  programmeCode: string;
}

export interface StudentFeeSummary {
  studentId: string;
  studentCode: string;
  fullName: string;
  email: string;
  enrolmentStatus: string;
  programmeId: string;
  programmeCode: string;
  programmeName: string;
  tuitionFee: string;
  totalPaid: string;
  balanceRemaining: string;
  dueDate: string;
  isOverdue: boolean;
  feeStatus: FeeStatus;
  paymentsCount: number;
}

export interface FeesOverviewStats {
  totalBilled: string;
  totalCollected: string;
  totalOutstanding: string;
  overdueCount: number;
}

export interface FeeLedgerFilters {
  q?: string;
  status?: string;
  programmeId?: string;
  page?: number;
  pageSize?: number;
}

export interface ListFeeLedgerResult {
  items: StudentFeeSummary[];
  stats: FeesOverviewStats;
  recentPayments: PaymentRecordItem[];
  pagination: PaginationMeta;
}

export interface RecordPaymentInput {
  studentId: string;
  amount: number | string;
  paidAt?: string;
  notes?: string;
}

function toCents(value: Prisma.Decimal | string | number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function formatMoneyFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function formatPaymentReference(year: number, seq: number): string {
  return `PAY-${year}-${String(seq).padStart(4, "0")}`;
}

async function generateNextPaymentReference(
  tx: Prisma.TransactionClient,
  year: number,
): Promise<string> {
  const prefix = `PAY-${year}-`;

  const latest = await tx.payment.findFirst({
    where: { referenceCode: { startsWith: prefix } },
    orderBy: { referenceCode: "desc" },
    select: { referenceCode: true },
  });

  if (!latest) {
    return formatPaymentReference(year, 1);
  }

  const seqPart = latest.referenceCode.split("-")[2] ?? "0";
  const parsed = Number.parseInt(seqPart, 10);
  const nextSeq = Number.isNaN(parsed) ? 1 : parsed + 1;

  return formatPaymentReference(year, nextSeq);
}

export async function getFeeLedger(
  filters: FeeLedgerFilters,
): Promise<ListFeeLedgerResult> {
  "use cache";
  const now = new Date();
  const trimmedQuery = filters.q?.trim().toLowerCase() ?? "";
  const statusFilter =
    filters.status && filters.status !== "ALL" ? filters.status : "ALL";
  const programmeFilter =
    filters.programmeId && filters.programmeId !== "ALL"
      ? filters.programmeId
      : "ALL";

  const where: Prisma.StudentWhereInput = {};
  if (programmeFilter !== "ALL") {
    where.programmeId = programmeFilter;
  }
  if (trimmedQuery) {
    where.OR = [
      { fullName: { contains: trimmedQuery, mode: "insensitive" } },
      { studentCode: { contains: trimmedQuery, mode: "insensitive" } },
      { email: { contains: trimmedQuery, mode: "insensitive" } },
    ];
  }

  const [students, recentPaymentRows] = await Promise.all([
    prisma.student.findMany({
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
        payments: {
          select: {
            amount: true,
          },
        },
      },
      orderBy: { studentCode: "asc" },
    }),
    prisma.payment.findMany({
      take: 8,
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            programme: {
              select: { code: true },
            },
          },
        },
      },
    }),
  ]);

  let totalBilledCents = 0;
  let totalCollectedCents = 0;
  let totalOutstandingCents = 0;
  let overdueCount = 0;

  const computedSummaries: StudentFeeSummary[] = students.map((student) => {
    const tuitionCents = toCents(student.programme.tuitionFee);
    const paidCents = student.payments.reduce(
      (sum, p) => sum + toCents(p.amount),
      0,
    );
    const remainingCents = Math.max(0, tuitionCents - paidCents);
    const isPastDue = student.programme.dueDate.getTime() < now.getTime();
    const isOverdue = remainingCents > 0 && isPastDue;

    let feeStatus: FeeStatus = "UNPAID";
    if (remainingCents === 0) {
      feeStatus = "PAID";
    } else if (isOverdue) {
      feeStatus = "OVERDUE";
    } else if (paidCents > 0) {
      feeStatus = "PARTIAL";
    }

    totalBilledCents += tuitionCents;
    totalCollectedCents += paidCents;
    totalOutstandingCents += remainingCents;
    if (isOverdue) {
      overdueCount += 1;
    }

    return {
      studentId: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      email: student.email,
      enrolmentStatus: student.enrolmentStatus,
      programmeId: student.programme.id,
      programmeCode: student.programme.code,
      programmeName: student.programme.name,
      tuitionFee: formatMoneyFromCents(tuitionCents),
      totalPaid: formatMoneyFromCents(paidCents),
      balanceRemaining: formatMoneyFromCents(remainingCents),
      dueDate: student.programme.dueDate.toISOString(),
      isOverdue,
      feeStatus,
      paymentsCount: student.payments.length,
    };
  });

  const filteredItems =
    statusFilter === "ALL"
      ? computedSummaries
      : computedSummaries.filter((item) => item.feeStatus === statusFilter);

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

  const totalCount = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + pageSize);

  const recentPayments: PaymentRecordItem[] = recentPaymentRows.map((p) => ({
    id: p.id,
    referenceCode: p.referenceCode,
    amount: p.amount.toString(),
    paidAt: p.paidAt.toISOString(),
    notes: p.notes,
    studentId: p.student.id,
    studentCode: p.student.studentCode,
    studentName: p.student.fullName,
    programmeCode: p.student.programme.code,
  }));

  return {
    items: paginatedItems,
    stats: {
      totalBilled: formatMoneyFromCents(totalBilledCents),
      totalCollected: formatMoneyFromCents(totalCollectedCents),
      totalOutstanding: formatMoneyFromCents(totalOutstandingCents),
      overdueCount,
    },
    recentPayments,
    pagination: {
      page: safePage,
      pageSize,
      totalCount,
      totalPages,
    },
  };
}

export async function recordStudentPayment(input: RecordPaymentInput) {
  const studentId = input.studentId?.trim();
  if (!studentId) {
    throw new AppError(
      "Please select a student.",
      400,
      "VALIDATION_ERROR",
      "studentId",
    );
  }

  const rawAmount = Number(input.amount);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    throw new AppError(
      "Payment amount must be greater than 0.",
      400,
      "VALIDATION_ERROR",
      "amount",
    );
  }

  const amountCents = Math.round(rawAmount * 100);
  if (amountCents <= 0) {
    throw new AppError(
      "Payment amount must be at least 0.01.",
      400,
      "VALIDATION_ERROR",
      "amount",
    );
  }

  const paidDate = input.paidAt ? new Date(input.paidAt) : new Date();
  if (Number.isNaN(paidDate.getTime())) {
    throw new AppError(
      "Invalid payment date.",
      400,
      "VALIDATION_ERROR",
      "paidAt",
    );
  }

  const notes = input.notes?.trim() || null;
  const year = paidDate.getFullYear();
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const student = await tx.student.findUnique({
          where: { id: studentId },
          include: {
            programme: {
              select: {
                code: true,
                tuitionFee: true,
              },
            },
            payments: {
              select: { amount: true },
            },
          },
        });

        if (!student) {
          throw new AppError(
            "Student record not found.",
            404,
            "NOT_FOUND",
            "studentId",
          );
        }

        const tuitionCents = toCents(student.programme.tuitionFee);
        const alreadyPaidCents = student.payments.reduce(
          (sum, p) => sum + toCents(p.amount),
          0,
        );
        const remainingCents = Math.max(0, tuitionCents - alreadyPaidCents);

        if (remainingCents === 0) {
          throw new AppError(
            `${student.fullName} (${student.studentCode}) has already paid their tuition in full.`,
            400,
            "ALREADY_PAID",
            "amount",
          );
        }

        if (amountCents > remainingCents) {
          throw new AppError(
            `Payment exceeds remaining balance of $${formatMoneyFromCents(remainingCents)}.`,
            400,
            "OVERPAYMENT_NOT_ALLOWED",
            "amount",
          );
        }

        const referenceCode = await generateNextPaymentReference(tx, year);

        const created = await tx.payment.create({
          data: {
            studentId,
            amount: formatMoneyFromCents(amountCents),
            paidAt: paidDate,
            referenceCode,
            notes,
          },
          include: {
            student: {
              select: {
                id: true,
                studentCode: true,
                fullName: true,
                programme: { select: { code: true } },
              },
            },
          },
        });

        return {
          id: created.id,
          referenceCode: created.referenceCode,
          amount: created.amount.toString(),
          paidAt: created.paidAt.toISOString(),
          notes: created.notes,
          studentId: created.student.id,
          studentCode: created.student.studentCode,
          studentName: created.student.fullName,
          programmeCode: created.student.programme.code,
        };
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002" &&
        attempt < maxAttempts
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new AppError(
    "Unable to generate a unique payment reference code.",
    409,
    "REFERENCE_CONFLICT",
    "referenceCode",
  );
}
