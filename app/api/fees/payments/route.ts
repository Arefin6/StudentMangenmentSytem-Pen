import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../../libs/api-error";
import { recordStudentPayment } from "../../../../libs/fee-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const payment = await recordStudentPayment(body);
    return NextResponse.json({ payment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
