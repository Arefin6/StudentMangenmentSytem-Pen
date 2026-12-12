import { prisma } from "../../libs/prisma";
import { listStudents } from "../../libs/student-service";
import { StudentEnrolmentView } from "../../components/StudentEnrolmentView";

interface StudentsPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function StudentsPage({
  searchParams,
}: StudentsPageProps) {
  const resolvedParams = await searchParams;
  const role = resolvedParams.role === "student" ? "student" : "staff";

  const [programmesRaw, pageResult] = await Promise.all([
    prisma.programme.findMany({
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        tuitionFee: true,
      },
    }),
    listStudents({ page: 1, pageSize: 5 }),
  ]);

  const programmes = programmesRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    tuitionFee: p.tuitionFee.toString(),
  }));

  return (
    <StudentEnrolmentView
      programmes={programmes}
      initialStudents={pageResult.students}
      initialPagination={pageResult.pagination}
      role={role}
    />
  );
}
