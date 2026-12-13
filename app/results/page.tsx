import { ResultsManagementView } from "@/components/ResultView";
import { prisma } from "../../libs/prisma";
import { listResults } from "../../libs/result-service";

interface ResultsPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const resolvedParams = await searchParams;
  const role = resolvedParams.role === "student" ? "student" : "staff";

  const [initialData, programmes, students, assessments] = await Promise.all([
    listResults({ role, page: 1, pageSize: 5 }),
    prisma.programme.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.student.findMany({
      orderBy: { studentCode: "asc" },
      select: { id: true, studentCode: true, fullName: true },
    }),
    prisma.assessment.findMany({
      orderBy: { deadline: "asc" },
      select: {
        id: true,
        title: true,
        module: true,
        programme: { select: { code: true } },
      },
    }),
  ]);

  const formattedAssessments = assessments.map((a) => ({
    id: a.id,
    title: a.title,
    module: a.module,
    programmeCode: a.programme?.code,
  }));

  return (
    <ResultsManagementView
      initialData={initialData}
      programmes={programmes}
      students={students}
      assessments={formattedAssessments}
      role={role}
    />
  );
}
