import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../../../libs/api-error";
import { setResultPublishStatus } from "../../../../../libs/result-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const isPublished = Boolean(body?.isPublished);

    const result = await setResultPublishStatus(id, isPublished);
    return NextResponse.json({ result });
  } catch (error) {
    return handleApiError(error);
  }
}
