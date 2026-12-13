import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../libs/api-error";
import { listResults, upsertResult } from "../../../libs/result-service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? undefined;
    const programmeId = searchParams.get("programmeId") ?? undefined;
    const publishStatus = searchParams.get("publishStatus") ?? undefined;
    const role = searchParams.get("role") === "student" ? "student" : "staff";
    const page = Number(searchParams.get("page") ?? "1");
    const pageSize = Number(searchParams.get("pageSize") ?? "5");

    const data = await listResults({
      q,
      programmeId,
      publishStatus,
      role,
      page: Number.isNaN(page) ? 1 : page,
      pageSize: Number.isNaN(pageSize) ? 5 : pageSize,
    });

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await upsertResult(body);
    return NextResponse.json({ result }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
