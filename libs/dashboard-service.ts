import "server-only";
import { prisma } from "./prisma";

export interface HomeDashboardData {
  role: "staff" | "student";
  counts: {
    students: number;
    programmes: number;
    assessments: number;
    submissions: number;
    publishedResults: number;
    withheldResults: number;
    overdueAccounts: number;
  };
  financials: {
    totalBilled: string;
    totalCollected: string;
    totalOutstanding: string;
  };
}

function toCents(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function formatMoneyFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export async function getHomeDashboardData(
  roleParam?: string,
): Promise<HomeDashboardData> {
  const role: "staff" | "student" =
    roleParam === "student" ? "student" : "staff";
  const nowMs = Date.now();

  const [
    studentCount,
    programmeCount,
    assessmentCount,
    submissionCount,
    publishedResults,
    withheldResults,
    studentsWithFees,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.programme.count(),
    prisma.assessment.count(),
    prisma.submission.count(),
    prisma.result.count({ where: { isPublished: true } }),
    prisma.result.count({ where: { isPublished: false } }),
    prisma.student.findMany({
      include: {
        programme: {
          select: {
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
    }),
  ]);

  let totalBilledCents = 0;
  let totalCollectedCents = 0;
  let totalOutstandingCents = 0;
  let overdueAccounts = 0;

  for (const student of studentsWithFees) {
    const tuitionCents = toCents(student.programme.tuitionFee);
    const paidCents = student.payments.reduce(
      (sum, p) => sum + toCents(p.amount),
      0,
    );
    const remainingCents = Math.max(0, tuitionCents - paidCents);

    totalBilledCents += tuitionCents;
    totalCollectedCents += paidCents;
    totalOutstandingCents += remainingCents;

    if (remainingCents > 0 && student.programme.dueDate.getTime() < nowMs) {
      overdueAccounts += 1;
    }
  }

  return {
    role,
    counts: {
      students: studentCount,
      programmes: programmeCount,
      assessments: assessmentCount,
      submissions: submissionCount,
      publishedResults,
      withheldResults,
      overdueAccounts,
    },
    financials: {
      totalBilled: formatMoneyFromCents(totalBilledCents),
      totalCollected: formatMoneyFromCents(totalCollectedCents),
      totalOutstanding: formatMoneyFromCents(totalOutstandingCents),
    },
  };
}
