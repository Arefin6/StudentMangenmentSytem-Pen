import { prisma } from "../../libs/prisma";
import { listAssessments } from "../../libs/assessment-service";
import { AssessmentsView } from "@/components/AssessmentView";

interface AssessmentsPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function AssessmentsPage({
  searchParams,
}: AssessmentsPageProps) {
  const resolvedParams = await searchParams;
  const role = resolvedParams.role === "student" ? "student" : "staff";

  const [initialData, programmes, students] = await Promise.all([
    listAssessments({ page: 1, pageSize: 5 }),
    prisma.programme.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.student.findMany({
      orderBy: { studentCode: "asc" },
      select: { id: true, studentCode: true, fullName: true },
    }),
  ]);

  return (
    <AssessmentsView
      initialData={initialData}
      programmes={programmes}
      students={students}
      role={role}
    />
  );
}
