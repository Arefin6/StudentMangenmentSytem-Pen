import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, EnrolmentStatus } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

type GradeClassification = "Distinction" | "Merit" | "Pass" | "Fail";

function classifyScore(score: number): GradeClassification {
  if (score >= 70) return "Distinction";
  if (score >= 60) return "Merit";
  if (score >= 40) return "Pass";
  return "Fail";
}

async function main() {
  // 1. Programmes (2 programmes)
  const csProgramme = await prisma.programme.upsert({
    where: { code: "BSC-CS" },
    update: {},
    create: {
      code: "BSC-CS",
      name: "BSc in Computer Science",
      tuitionFee: "4800.00",
      dueDate: new Date("2026-10-15T00:00:00.000Z"),
    },
  });

  const busProgramme = await prisma.programme.upsert({
    where: { code: "BBA-MGMT" },
    update: {},
    create: {
      code: "BBA-MGMT",
      name: "BBA in Business Management",
      tuitionFee: "4200.00",
      dueDate: new Date("2027-02-15T00:00:00.000Z"),
    },
  });

  // 2. Students (6 students across all 4 enrolment statuses)
  const studentsSeed = [
    {
      studentCode: "SMS-2026-0001",
      fullName: "Nadia Rahman",
      email: "nadia.rahman@sms.edu",
      dateOfBirth: new Date("2003-04-14T00:00:00.000Z"),
      academicYear: "2026/2027",
      enrolmentStatus: EnrolmentStatus.ENROLLED,
      programmeId: csProgramme.id,
    },
    {
      studentCode: "SMS-2026-0002",
      fullName: "Tariq Mahmud",
      email: "tariq.mahmud@sms.edu",
      dateOfBirth: new Date("2002-09-22T00:00:00.000Z"),
      academicYear: "2026/2027",
      enrolmentStatus: EnrolmentStatus.ENROLLED,
      programmeId: csProgramme.id,
    },
    {
      studentCode: "SMS-2026-0003",
      fullName: "Samira Chowdhury",
      email: "samira.chowdhury@sms.edu",
      dateOfBirth: new Date("2003-01-19T00:00:00.000Z"),
      academicYear: "2026/2027",
      enrolmentStatus: EnrolmentStatus.ENROLLED,
      programmeId: busProgramme.id,
    },
    {
      studentCode: "SMS-2026-0004",
      fullName: "Rohan Das",
      email: "rohan.das@sms.edu",
      dateOfBirth: new Date("2002-11-05T00:00:00.000Z"),
      academicYear: "2026/2027",
      enrolmentStatus: EnrolmentStatus.DEFERRED,
      programmeId: csProgramme.id,
    },
    {
      studentCode: "SMS-2026-0005",
      fullName: "Farhana Islam",
      email: "farhana.islam@sms.edu",
      dateOfBirth: new Date("2001-07-28T00:00:00.000Z"),
      academicYear: "2025/2026",
      enrolmentStatus: EnrolmentStatus.COMPLETED,
      programmeId: busProgramme.id,
    },
    {
      studentCode: "SMS-2026-0006",
      fullName: "Arifuzzaman Khan",
      email: "arif.khan@sms.edu",
      dateOfBirth: new Date("2003-03-11T00:00:00.000Z"),
      academicYear: "2026/2027",
      enrolmentStatus: EnrolmentStatus.WITHDRAWN,
      programmeId: busProgramme.id,
    },
  ];

  for (const student of studentsSeed) {
    await prisma.student.upsert({
      where: { studentCode: student.studentCode },
      update: {},
      create: student,
    });
  }

  const seededStudents = await prisma.student.findMany({
    where: {
      studentCode: { in: studentsSeed.map((s) => s.studentCode) },
    },
  });

  const byCode = new Map(seededStudents.map((s) => [s.studentCode, s]));
  const s1 = byCode.get("SMS-2026-0001");
  const s2 = byCode.get("SMS-2026-0002");
  const s3 = byCode.get("SMS-2026-0003");
  const s5 = byCode.get("SMS-2026-0005");

  if (!s1 || !s2 || !s3 || !s5) {
    throw new Error("Expected seeded students were missing after upsert.");
  }

  // 3. Payments
  const paymentsSeed = [
    {
      referenceCode: "PAY-2026-0001",
      studentId: s1.id,
      amount: "2000.00",
      paidAt: new Date("2026-09-10T10:30:00.000Z"),
      notes: "Initial tuition instalment",
    },
    {
      referenceCode: "PAY-2026-0002",
      studentId: s2.id,
      amount: "4800.00",
      paidAt: new Date("2026-09-20T14:15:00.000Z"),
      notes: "Full programme fee settled",
    },
    {
      referenceCode: "PAY-2026-0003",
      studentId: s3.id,
      amount: "1500.00",
      paidAt: new Date("2026-11-02T09:00:00.000Z"),
      notes: "First instalment paid",
    },
    {
      referenceCode: "PAY-2026-0004",
      studentId: s5.id,
      amount: "4200.00",
      paidAt: new Date("2025-10-01T11:45:00.000Z"),
      notes: "Full programme fee settled",
    },
  ];

  for (const payment of paymentsSeed) {
    await prisma.payment.upsert({
      where: { referenceCode: payment.referenceCode },
      update: {},
      create: payment,
    });
  }

  // 4. Assessments
  const assessment1 = await prisma.assessment.upsert({
    where: { id: "seed-assessment-1" },
    update: {},
    create: {
      id: "seed-assessment-1",
      title: "Relational Schema & SQL Queries",
      module: "CS201 - Database Systems",
      deadline: new Date("2026-12-05T23:59:59.000Z"),
      programmeId: csProgramme.id,
    },
  });

  const assessment2 = await prisma.assessment.upsert({
    where: { id: "seed-assessment-2" },
    update: {},
    create: {
      id: "seed-assessment-2",
      title: "Operations & Supply Chain Case Study",
      module: "BUS204 - Operations Management",
      deadline: new Date("2026-12-28T23:59:59.000Z"),
      programmeId: busProgramme.id,
    },
  });

  // 5. Submissions
  // await prisma.submission.upsert({
  //   where: {
  //     studentId_assessmentId: {
  //       studentId: s1.id,
  //       assessmentId: assessment1.id,
  //     },
  //   },
  //   update: {},
  //   create: {
  //     studentId: s1.id,
  //     assessmentId: assessment1.id,
  //     fileName: "nadia-rahman-db-schema.pdf",
  //     fileMimeType: "application/pdf",
  //     fileSize: 248500,
  //     storagePath: "/uploads/seed/nadia-rahman-db-schema.pdf",
  //     submittedAt: new Date("2026-12-03T16:20:00.000Z"),
  //     isLate: false,
  //   },
  // });

  // await prisma.submission.upsert({
  //   where: {
  //     studentId_assessmentId: {
  //       studentId: s2.id,
  //       assessmentId: assessment1.id,
  //     },
  //   },
  //   update: {},
  //   create: {
  //     studentId: s2.id,
  //     assessmentId: assessment1.id,
  //     fileName: "tariq-mahmud-sql-lab.docx",
  //     fileMimeType:
  //       "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  //     fileSize: 184200,
  //     storagePath: "/uploads/seed/tariq-mahmud-sql-lab.docx",
  //     submittedAt: new Date("2026-12-07T09:15:00.000Z"),
  //     isLate: true,
  //   },
  // });

  // 6. Results (mix of published and withheld)
  const resultsSeed = [
    {
      studentId: s1.id,
      assessmentId: assessment1.id,
      score: 78.5,
      isPublished: true,
      publishedAt: new Date("2026-12-09T12:00:00.000Z"),
    },
    {
      studentId: s2.id,
      assessmentId: assessment1.id,
      score: 64.0,
      isPublished: false,
      publishedAt: null,
    },
    {
      studentId: s3.id,
      assessmentId: assessment2.id,
      score: 52.0,
      isPublished: true,
      publishedAt: new Date("2026-12-10T10:00:00.000Z"),
    },
  ];

  for (const result of resultsSeed) {
    await prisma.result.upsert({
      where: {
        studentId_assessmentId: {
          studentId: result.studentId,
          assessmentId: result.assessmentId,
        },
      },
      update: {},
      create: {
        studentId: result.studentId,
        assessmentId: result.assessmentId,
        score: result.score.toFixed(2),
        classification: classifyScore(result.score),
        isPublished: result.isPublished,
        publishedAt: result.publishedAt,
      },
    });
  }

  console.log("Seed completed.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
