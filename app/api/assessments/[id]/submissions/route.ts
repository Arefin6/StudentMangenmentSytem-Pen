import { NextRequest, NextResponse } from "next/server";
import { AppError, handleApiError } from "../../../../../libs/api-error";
import { submitAssessmentFile } from "../../../../../libs/assessment-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id: assessmentId } = await context.params;
    const formData = await request.formData();

    const studentIdValue = formData.get("studentId");
    const fileValue = formData.get("file");

    const studentId =
      typeof studentIdValue === "string" ? studentIdValue.trim() : "";

    if (!(fileValue instanceof File)) {
      throw new AppError(
        "Please choose a PDF or DOCX file to upload.",
        400,
        "VALIDATION_ERROR",
        "file",
      );
    }

    const submission = await submitAssessmentFile({
      assessmentId,
      studentId,
      file: fileValue,
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
