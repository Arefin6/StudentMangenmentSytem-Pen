import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../libs/api-error";
import { enrollStudent, listStudents } from "../../../libs/student-service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? undefined;
    const programmeId = searchParams.get("programmeId") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const students = await listStudents({ q, programmeId, status });

    const serialized = students.map((s) => ({
      ...s,
      programme: {
        ...s.programme,
        tuitionFee: s.programme.tuitionFee.toString(),
      },
    }));

    return NextResponse.json({ students: serialized });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await enrollStudent(body);

    return NextResponse.json(
      {
        student: {
          ...created,
          programme: {
            ...created.programme,
            tuitionFee: created.programme.tuitionFee.toString(),
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
