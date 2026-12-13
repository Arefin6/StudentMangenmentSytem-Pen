// src/app/api/submissions/[id]/download/route.ts
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "../../../../../libs/api-error";
import { getSubmissionDownloadPayload } from "../../../../../libs/assessment-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { fileName, fileMimeType, buffer } =
      await getSubmissionDownloadPayload(id);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": fileMimeType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
