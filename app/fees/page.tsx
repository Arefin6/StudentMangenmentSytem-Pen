import { prisma } from "../../libs/prisma";
import { getFeeLedger } from "../../libs/fee-service";
import { FeesManagementView } from "@/components/FeesManagmentView";

interface FeesPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function FeesPage({ searchParams }: FeesPageProps) {
  const resolvedParams = await searchParams;
  const role = resolvedParams.role === "student" ? "student" : "staff";

  const [initialData, programmes, students] = await Promise.all([
    getFeeLedger({ page: 1, pageSize: 5 }),
    prisma.programme.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.student.findMany({
      orderBy: { studentCode: "asc" },
      select: {
        id: true,
        studentCode: true,
        fullName: true,
        programme: { select: { code: true } },
      },
    }),
  ]);

  const studentOptions = students.map((s) => ({
    id: s.id,
    studentCode: s.studentCode,
    fullName: s.fullName,
    programmeCode: s.programme.code,
  }));

  return (
    <FeesManagementView
      initialData={initialData}
      programmes={programmes}
      studentOptions={studentOptions}
      role={role}
    />
  );
}
