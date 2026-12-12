import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../../libs/api-error";
import {
  getStudentById,
  updateStudent,
} from "../../../../libs/student-service";
interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const student = await getStudentById(id);
    return NextResponse.json({ student });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const student = await updateStudent(id, body);
    return NextResponse.json({ student });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return PATCH(request, context);
}
