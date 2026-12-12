import { StudentEnrolmentClient } from "@/components/StudentEnrolment";
import { prisma } from "../../libs/prisma";
import { listStudents } from "../../libs/student-service";

interface StudentsPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function StudentsPage({
  searchParams,
}: StudentsPageProps) {
  const resolvedParams = await searchParams;
  const role = resolvedParams.role === "student" ? "student" : "staff";

  const [programmesRaw, studentsRaw] = await Promise.all([
    prisma.programme.findMany({
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        tuitionFee: true,
      },
    }),
    listStudents({}),
  ]);

  const programmes = programmesRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    tuitionFee: p.tuitionFee.toString(),
  }));

  const initialStudents = studentsRaw.map((s) => ({
    id: s.id,
    studentCode: s.studentCode,
    fullName: s.fullName,
    email: s.email,
    dateOfBirth: s.dateOfBirth.toISOString(),
    academicYear: s.academicYear,
    enrolmentStatus: s.enrolmentStatus,
    programmeId: s.programmeId,
    programme: {
      id: s.programme.id,
      code: s.programme.code,
      name: s.programme.name,
      tuitionFee: s.programme.tuitionFee.toString(),
    },
  }));

  return (
    <StudentEnrolmentClient
      programmes={programmes}
      initialStudents={initialStudents}
      role={role}
    />
  );
}
